const express = require("express");
const router = express.Router();
const pool = require("./db");

const VALID_STATUS = ["Dipinjam", "Dikembalikan", "Terlambat"];

function normalizeStatus(value) {
  const trimmed = String(value || "").trim().toLowerCase();
  return VALID_STATUS.find((s) => s.toLowerCase() === trimmed) || null;
}

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.*,
        a.nama_alat,
        k.nama_kategori
      FROM peminjaman p
      LEFT JOIN alat a ON p.id_alat = a.id_alat
      LEFT JOIN kategori_alat k ON a.id_kategori = k.id_kategori
      ORDER BY p.id_peminjaman
    `);

    res.status(200).json({
      message: "Data peminjaman berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil data peminjaman:", error.message);
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id_peminjaman", async (req, res) => {
  const id_peminjaman = parseInt(req.params.id_peminjaman, 10);
  if (!Number.isSafeInteger(id_peminjaman) || id_peminjaman <= 0) {
    return res.status(400).json({ error: "ID peminjaman tidak valid" });
  }

  try {
    const result = await pool.query(
      `SELECT p.*, a.nama_alat, k.nama_kategori
       FROM peminjaman p
       LEFT JOIN alat a ON p.id_alat = a.id_alat
       LEFT JOIN kategori_alat k ON a.id_kategori = k.id_kategori
       WHERE p.id_peminjaman = $1`,
      [id_peminjaman]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Data peminjaman tidak ditemukan",
      });
    }

    res.status(200).json({
      message: "Data peminjaman berhasil diambil",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengambil data:", error.message);
    res.status(500).json({ error: error.message });
  }
});

router.post("/", async (req, res) => {
  const id_alat = parseInt(req.body.id_alat, 10);
  const nama_peminjam = String(req.body.nama_peminjam || "").trim();
  const kelas = String(req.body.kelas || "").trim();
  const tanggal_pinjam = req.body.tanggal_pinjam;
  const tanggal_kembali = req.body.tanggal_kembali || null;
  const jumlah = parseInt(req.body.jumlah, 10);
  const rawStatus = String(req.body.status || "").trim();
  const status = rawStatus
    ? normalizeStatus(rawStatus)
    : (tanggal_kembali ? "Dikembalikan" : "Dipinjam");

  if (!status) {
    return res.status(400).json({
      error: `Status tidak valid. Pilihan: ${VALID_STATUS.join(", ")}`,
    });
  }

  const finalTanggalKembali = status === "Dikembalikan" && !tanggal_kembali
    ? getTodayDate()
    : tanggal_kembali;

  if (!Number.isSafeInteger(id_alat) || id_alat <= 0 || !nama_peminjam || !kelas || !tanggal_pinjam || isNaN(jumlah) || jumlah <= 0) {
    return res.status(400).json({ error: "Semua field wajib diisi dengan benar" });
  }

  try {
    const alatCheck = await pool.query("SELECT id_alat FROM alat WHERE id_alat = $1", [id_alat]);
    if (alatCheck.rows.length === 0) {
      return res.status(400).json({ error: "Data alat tidak ditemukan di database" });
    }

    const result = await pool.query(
      `INSERT INTO peminjaman
      (id_alat, nama_peminjam, kelas, tanggal_pinjam,
       tanggal_kembali, jumlah, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        id_alat,
        nama_peminjam,
        kelas,
        tanggal_pinjam,
        finalTanggalKembali,
        jumlah,
        status
      ]
    );

    const created = await pool.query(
      `SELECT p.*, a.nama_alat, k.nama_kategori
       FROM peminjaman p
       LEFT JOIN alat a ON p.id_alat = a.id_alat
       LEFT JOIN kategori_alat k ON a.id_kategori = k.id_kategori
       WHERE p.id_peminjaman = $1`,
      [result.rows[0].id_peminjaman]
    );

    res.status(201).json({
      message: "Data peminjaman berhasil ditambahkan",
      data: created.rows[0] || result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menambahkan peminjaman:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({ error: "Alat tidak valid" });
    }
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id_peminjaman", async (req, res) => {
  const id_peminjaman = parseInt(req.params.id_peminjaman, 10);
  if (!Number.isSafeInteger(id_peminjaman) || id_peminjaman <= 0) {
    return res.status(400).json({ error: "ID peminjaman tidak valid" });
  }

  const {
    id_alat,
    nama_peminjam,
    kelas,
    tanggal_pinjam,
    tanggal_kembali,
    jumlah,
    status
  } = req.body || {};

  try {
    const existing = await pool.query(
      "SELECT * FROM peminjaman WHERE id_peminjaman = $1",
      [id_peminjaman]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: "Data peminjaman tidak ditemukan",
      });
    }

    const cur = existing.rows[0];
    const finalIdAlat = id_alat !== undefined && id_alat !== "" ? parseInt(id_alat, 10) : cur.id_alat;
    const finalNamaPeminjam = nama_peminjam !== undefined ? String(nama_peminjam).trim() : cur.nama_peminjam;
    const finalKelas = kelas !== undefined ? String(kelas).trim() : cur.kelas;
    const finalTanggalPinjam = tanggal_pinjam !== undefined && tanggal_pinjam !== "" ? tanggal_pinjam : cur.tanggal_pinjam;
    const finalTanggalKembali = tanggal_kembali !== undefined ? (tanggal_kembali || null) : cur.tanggal_kembali;
    const finalJumlah = jumlah !== undefined && jumlah !== "" ? parseInt(jumlah, 10) : cur.jumlah;
    const hasStatusInput = status !== undefined && String(status).trim() !== "";
    const finalStatus = hasStatusInput
      ? normalizeStatus(status)
      : (finalTanggalKembali ? "Dikembalikan" : cur.status);

    if (!finalStatus) {
      return res.status(400).json({
        error: `Status tidak valid. Pilihan: ${VALID_STATUS.join(", ")}`,
      });
    }

    const resolvedTanggalKembali = finalStatus === "Dikembalikan" && !finalTanggalKembali
      ? getTodayDate()
      : finalTanggalKembali;

    if (!Number.isSafeInteger(finalIdAlat) || finalIdAlat <= 0 || !finalNamaPeminjam || !finalKelas || !finalTanggalPinjam || isNaN(finalJumlah) || finalJumlah <= 0) {
      return res.status(400).json({ error: "Semua field wajib diisi dengan benar" });
    }

    const alatCheck = await pool.query("SELECT id_alat FROM alat WHERE id_alat = $1", [finalIdAlat]);
    if (alatCheck.rows.length === 0) {
      return res.status(400).json({ error: "Data alat tidak ditemukan di database" });
    }

    await pool.query(
      `UPDATE peminjaman
       SET id_alat = $1,
           nama_peminjam = $2,
           kelas = $3,
           tanggal_pinjam = $4,
           tanggal_kembali = $5,
           jumlah = $6,
           status = $7
       WHERE id_peminjaman = $8
       RETURNING *`,
      [
        finalIdAlat,
        finalNamaPeminjam,
        finalKelas,
        finalTanggalPinjam,
        resolvedTanggalKembali,
        finalJumlah,
        finalStatus,
        id_peminjaman
      ]
    );

    const updatedResult = await pool.query(
      `SELECT p.*, a.nama_alat, k.nama_kategori
       FROM peminjaman p
       LEFT JOIN alat a ON p.id_alat = a.id_alat
       LEFT JOIN kategori_alat k ON a.id_kategori = k.id_kategori
       WHERE p.id_peminjaman = $1`,
      [id_peminjaman]
    );

    res.status(200).json({
      message: "Data peminjaman berhasil diperbarui",
      data: updatedResult.rows[0],
    });
  } catch (error) {
    console.error("Gagal memperbarui peminjaman:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({ error: "Alat tidak valid" });
    }
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id_peminjaman", async (req, res) => {
  const id_peminjaman = parseInt(req.params.id_peminjaman, 10);
  if (!Number.isSafeInteger(id_peminjaman) || id_peminjaman <= 0) {
    return res.status(400).json({ error: "ID peminjaman tidak valid" });
  }

  try {
    const result = await pool.query(
      "DELETE FROM peminjaman WHERE id_peminjaman = $1 RETURNING *",
      [id_peminjaman]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Data peminjaman tidak ditemukan" });
    }

    res.status(200).json({
      message: "Data peminjaman berhasil dihapus",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menghapus peminjaman:", error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;