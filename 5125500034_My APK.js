        const viewTitles = { dashboard: "Ringkasan", borrow: "Pinjam alat", records: "Daftar peminjaman", about: "Tentang" };
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const dateField = document.getElementById("tanggalPinjam");
        const today = new Date();
        const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        dateField.min = localDate;
        dateField.value = localDate;
        document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(today);

        function navigate(viewName) {
            if (!viewTitles[viewName]) return;
            const current = document.querySelector(".view.active");
            if (current && current.id !== `view-${viewName}`) {
                current.classList.remove("active");
                const next = document.getElementById(`view-${viewName}`);
                next.classList.add("active");
                if (!reducedMotion.matches && typeof next.animate === "function") {
                    next.animate(
                        [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }],
                        { duration: 300, easing: "cubic-bezier(.2,.7,.2,1)" }
                    );
                }
            }
            document.querySelectorAll(".nav-button[data-view]").forEach(button => {
                if (button.dataset.view === viewName) button.setAttribute("aria-current", "page");
                else button.removeAttribute("aria-current");
            });
            document.getElementById("crumbCurrent").textContent = viewTitles[viewName];
            window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
        }

        document.querySelectorAll(".nav-button[data-view]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.view)));
        document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.go)));

        function readLoans() {
            try {
                const data = JSON.parse(localStorage.getItem("ruangStudioLoans") || "[]");
                if (!Array.isArray(data)) throw new Error("Data peminjaman tersimpan bukan daftar yang valid.");
                return data;
            } catch (error) {
                console.error("Gagal membaca data peminjaman lokal.", error);
                return [];
            }
        }

        function renderLoans() {
            const loans = readLoans();
            const currentMonth = new Date().toISOString().slice(0, 7);
            document.getElementById("activeCount").innerHTML = `${loans.filter(loan => loan.status === "Menunggu").length}<small>alat</small>`;
            document.getElementById("monthCount").innerHTML = `${loans.filter(loan => loan.created.slice(0, 7) === currentMonth).length}<small>pengajuan</small>`;
            const rows = loans.map(loan => {
                const date = new Date(`${loan.tanggal}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
                const statusClass = loan.status === "Selesai" ? "status returned" : "status";
                return { loan, date, statusClass };
            });
            const recentRows = document.getElementById("recentRows");
            const allRows = document.getElementById("allRows");
            recentRows.innerHTML = rows.slice(0, 4).map(({ loan, date, statusClass }) => `<tr><td>${escapeHtml(loan.nama)}</td><td>${escapeHtml(loan.alat)}</td><td>${date}</td><td><span class="${statusClass}">${escapeHtml(loan.status)}</span></td></tr>`).join("") || '<tr><td class="empty-row" colspan="4">Belum ada pengajuan. Yuk, pinjam alat pertamamu!</td></tr>';
            allRows.innerHTML = rows.map(({ loan, date, statusClass }) => `<tr><td>${escapeHtml(loan.nama)}</td><td>${escapeHtml(loan.nim)}</td><td>${escapeHtml(loan.alat)}</td><td>${date}</td><td>${escapeHtml(loan.durasi)}</td><td><span class="${statusClass}">${escapeHtml(loan.status)}</span></td></tr>`).join("") || '<tr><td class="empty-row" colspan="6">Daftar masih kosong. Pengajuanmu akan tampil di sini.</td></tr>';
        }

        function escapeHtml(value) {
            return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
        }
        function setError(input, message, invalid) {
            input.setAttribute("aria-invalid", String(invalid));
            document.getElementById(message).classList.toggle("visible", invalid);
        }
        function showToast(message) {
            const toast = document.getElementById("toast");
            toast.textContent = message;
            toast.classList.add("show");
            window.setTimeout(() => toast.classList.remove("show"), 2800);
        }
        function animateProgress() {
            const bar = document.getElementById("progressBar");
            if (reducedMotion.matches) {
                bar.style.width = "100%";
                return Promise.resolve();
            }
            return new Promise(resolve => {
                const start = performance.now();
                const duration = 850;
                function frame(now) {
                    const progress = Math.min((now - start) / duration, 1);
                    bar.style.width = `${Math.round(progress * 100)}%`;
                    if (progress < 1) requestAnimationFrame(frame);
                    else resolve();
                }
                requestAnimationFrame(frame);
            });
        }

        const form = document.getElementById("borrowForm");
        const nama = document.getElementById("namaLengkap");
        const nim = document.getElementById("idIdentitas");
        const alat = document.getElementById("jenisAlat");
        const tanggal = document.getElementById("tanggalPinjam");
        const btnSubmit = document.getElementById("btnSubmit");

        form.addEventListener("submit", async event => {
            event.preventDefault();
            const validNama = nama.value.trim().length > 0;
            const validNim = /^\d{10,16}$/.test(nim.value.trim());
            const validAlat = alat.value !== "";
            const validTanggal = tanggal.value !== "" && tanggal.value >= localDate;
            setError(nama, "errNama", !validNama);
            setError(nim, "errId", !validNim);
            setError(alat, "errAlat", !validAlat);
            setError(tanggal, "errTanggal", !validTanggal);

            if (!validNama || !validNim || !validAlat || !validTanggal) {
                const invalidInput = form.querySelector('[aria-invalid="true"]');
                invalidInput.focus();
                if (!reducedMotion.matches && typeof form.animate === "function") {
                    form.animate(
                        [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }],
                        { duration: 280, easing: "ease-out" }
                    );
                }
                return;
            }

            btnSubmit.disabled = true;
            btnSubmit.textContent = "Mengirim pengajuan…";
            await animateProgress();
            const loans = readLoans();
            loans.unshift({
                nama: nama.value.trim(),
                nim: nim.value.trim(),
                alat: alat.value,
                tanggal: tanggal.value,
                durasi: document.getElementById("durasi").value,
                status: "Menunggu",
                created: new Date().toISOString()
            });
            try {
                localStorage.setItem("ruangStudioLoans", JSON.stringify(loans));
            } catch (error) {
                console.error("Gagal menyimpan data peminjaman.", error);
                showToast("Data tidak dapat disimpan di browser ini. Coba lagi.");
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = 'Kirim pengajuan <svg><use href="#i-plus"></use></svg>';
                document.getElementById("progressBar").style.width = "0";
                return;
            }
            renderLoans();
            navigate("dashboard");
            form.reset();
            dateField.value = localDate;
            document.getElementById("progressBar").style.width = "0";
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = 'Kirim pengajuan <svg><use href="#i-plus"></use></svg>';
            showToast("Pengajuan berhasil dikirim. Terima kasih!");
            navigate("records");
        });

        nama.addEventListener("input", () => setError(nama, "errNama", false));
        nim.addEventListener("input", () => {
            nim.value = nim.value.replace(/\D/g, "").slice(0, 16);
            setError(nim, "errId", false);
        });
        alat.addEventListener("change", () => setError(alat, "errAlat", false));
        tanggal.addEventListener("change", () => setError(tanggal, "errTanggal", false));
        renderLoans();
