const API_URL = "https://backend-p-alat-sheila.vercel.app/api";

async function ambilData(endpoint) {
  const response = await fetch(`${API_URL}/${endpoint}`);
  const hasil = await response.json();

  if (!response.ok) {
    throw new Error(hasil.message || "Gagal mengambil data");
  }

  return hasil.data || [];
}

// DASHBOARD

async function loadDashboard() {
  const totalAlat = document.getElementById("total-alat");
  const totalKategori = document.getElementById("total-kategori");
  const totalStok = document.getElementById("total-stok");
  if (!totalAlat && !totalKategori && !totalStok) return;

  try {
    const [alat, kategori] = await Promise.all([
      ambilData("alat"),
      ambilData("kategori"),
    ]);

    if (totalAlat) totalAlat.textContent = alat.length;
    if (totalKategori) totalKategori.textContent = kategori.length;

    if (totalStok) {
      totalStok.textContent = alat.reduce(
        (total, item) => total + Number(item.stok || 0),
        0,
      );
    }
  } catch (error) {
    console.error("Dashboard:", error.message);
  }
}

// DATA ALAT

async function loadAlat() {
  const tabel = document.getElementById("tabel-alat");
  if (!tabel) return;

  try {
    const data = await ambilData("alat");

    if (data.length === 0) {
      tabel.innerHTML = `
                <tr><td colspan="6">Belum ada data alat.</td></tr>
            `;
      return;
    }

    tabel.innerHTML = data
      .map(
        (alat) => `
            <tr class="border-t">
                <td class="p-4">${alat.id_alat}</td>
                <td class="p-4">${alat.nama_alat}</td>
                <td class="p-4">${alat.id_kategori}</td>
                <td class="p-4">${alat.kondisi}</td>
                <td class="p-4">${alat.stok}</td>
                <td class="p-4">${alat.lokasi}</td>
            </tr>
        `,
      )
      .join("");
  } catch (error) {
    tabel.innerHTML = `
            <tr><td colspan="6">${error.message}</td></tr>
        `;
  }
}

// DATA KATEGORI

async function loadKategori() {
  const tabel = document.getElementById("tabel-kategori");
  const select = document.getElementById("id_kategori");
  if (!tabel && !select) return;

  try {
    const data = await ambilData("kategori");

    if (tabel) {
      tabel.innerHTML = data
        .map(
          (kategori) => `
                <tr class="border-t">
                    <td class="p-4">${kategori.id_kategori ?? kategori.id}</td>
                    <td class="p-4">${kategori.nama_kategori ?? kategori.nama ?? kategori.name}</td>
                    <td class="p-4">${kategori.deskripsi ?? kategori.desc ?? "-"}</td>
                </tr>
            `,
        )
        .join("");
    }

    if (select) {
      select.innerHTML = '<option value="">Pilih kategori</option>';

      data.forEach((kategori) => {
        const id = kategori.id_kategori ?? kategori.id;
        const nama = kategori.nama_kategori ?? kategori.nama ?? kategori.name;

        select.innerHTML += `
                    <option value="${id}">${nama}</option>
                `;
      });
    }
  } catch (error) {
    console.error("Kategori:", error.message);
  }
}

// TAMBAH ALAT

const formAlat = document.getElementById("form-alat");

if (formAlat) {
  formAlat.addEventListener("submit", async function (event) {
    event.preventDefault();

    const data = {
      nama_alat: document.getElementById("nama_alat").value,
      id_kategori: Number(document.getElementById("id_kategori").value),
      kondisi: document.getElementById("kondisi").value,
      stok: Number(document.getElementById("stok").value),
      lokasi: document.getElementById("lokasi").value,
    };

    try {
      const response = await fetch(`${API_URL}/alat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const hasil = await response.json();

      if (!response.ok) {
        throw new Error(hasil.message || "Gagal menambahkan alat");
      }

      alert("Data alat berhasil ditambahkan!");
      window.location.href = "data alat.html";
    } catch (error) {
      document.getElementById("pesan").textContent = error.message;
    }
  });
}

// DATA PEMINJAMAN

async function loadPeminjaman() {
  const tabel = document.getElementById("tabel-peminjaman");
  if (!tabel) return;

  try {
    const data = await ambilData("peminjaman");

    if (data.length === 0) {
      tabel.innerHTML = `
                <tr><td colspan="3">Belum ada data peminjaman.</td></tr>
            `;
      return;
    }

    tabel.innerHTML = data
      .map(
        (item) => `
            <tr class="border-t">
                <td class="p-4">${item.id_peminjaman ?? item.id ?? "-"}</td>
                <td class="p-4">${item.nama_peminjam ?? item.nama ?? "-"}</td>
                <td class="p-4">${item.status ?? "-"}</td>
            </tr>
        `,
      )
      .join("");
  } catch (error) {
    tabel.innerHTML = `
            <tr><td colspan="3">${error.message}</td></tr>
        `;
  }
}

// FORM TAMBAH PEMINJAMAN

async function loadPilihanAlat() {
  const select = document.getElementById("id_alat");
  if (!select) return;

  try {
    const data = await ambilData("alat");

    select.innerHTML = '<option value="">Pilih alat</option>';

    data.forEach((alat) => {
      select.innerHTML += `
                <option value="${alat.id_alat}">
                    ${alat.nama_alat} - Stok ${alat.stok}
                </option>
            `;
    });
  } catch (error) {
    console.error(error.message);
  }
}

// JALANKAN SESUAI HALAMAN

document.addEventListener("DOMContentLoaded", function () {
  loadDashboard();
  loadAlat();
  loadKategori();
  loadPeminjaman();
  loadPilihanAlat();
});
