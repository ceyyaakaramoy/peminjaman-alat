const express = require('express');
const router = express.Router();
const pool = require('./db');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query("SELECT alat.*, kategori_alat.nama_kategori FROM alat LEFT JOIN kategori_alat ON alat.id_kategori = kategori_alat.id_kategori ORDER BY id_alat");
    res.status(200).json({
      message: "Data alat berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil data alat:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat mengambil data alat" });
  }
});

router.get("/:id_alat", async (req, res) => {
  const id_alat = parseInt(req.params.id_alat, 10);
  if (!Number.isSafeInteger(id_alat) || id_alat <= 0) {
    return res.status(400).json({ error: "ID alat tidak valid" });
  }
  try {
    const result = await pool.query(
      "SELECT alat.*, kategori_alat.nama_kategori FROM alat LEFT JOIN kategori_alat ON alat.id_kategori = kategori_alat.id_kategori WHERE alat.id_alat = $1",
      [id_alat]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Data alat tidak ditemukan" });
    }
    res.status(200).json({
      message: "Data alat berhasil diambil",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengambil data alat:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat mengambil data alat" });
  }
});

router.post("/", async (req, res) => {
  try {
    const id_kategori = parseInt(req.body.id_kategori, 10);
    const nama_alat = String(req.body.nama_alat || "").trim();
    const kondisi = String(req.body.kondisi || "").trim();
    const stok = parseInt(req.body.stok, 10);
    const lokasi = String(req.body.lokasi || "").trim();

    if (!Number.isSafeInteger(id_kategori) || id_kategori <= 0 || !nama_alat || !kondisi || isNaN(stok) || stok < 0 || !lokasi) {
      return res.status(400).json({ error: "Semua field wajib diisi dengan benar" });
    }

    const kategoriCheck = await pool.query("SELECT id_kategori FROM kategori_alat WHERE id_kategori = $1", [id_kategori]);
    if (kategoriCheck.rows.length === 0) {
      return res.status(400).json({ error: "Kategori tidak ditemukan di database" });
    }

    const result = await pool.query(
      "INSERT INTO alat (id_kategori, nama_alat, kondisi, stok, lokasi) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [id_kategori, nama_alat, kondisi, stok, lokasi]
    );

    const created = await pool.query(
      "SELECT alat.*, kategori_alat.nama_kategori FROM alat LEFT JOIN kategori_alat ON alat.id_kategori = kategori_alat.id_kategori WHERE alat.id_alat = $1",
      [result.rows[0].id_alat]
    );

    res.status(201).json({
      message: "Data alat berhasil ditambahkan",
      data: created.rows[0] || result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menambahkan data alat:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({ error: "Kategori tidak valid" });
    }
    res.status(500).json({ error: "Terjadi kesalahan saat menambahkan data alat" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const id_kategori = parseInt(req.body.id_kategori, 10);
    const nama_alat = String(req.body.nama_alat || "").trim();
    const kondisi = String(req.body.kondisi || "").trim();
    const stok = parseInt(req.body.stok, 10);
    const lokasi = String(req.body.lokasi || "").trim();

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID alat tidak valid" });
    }

    if (!Number.isSafeInteger(id_kategori) || id_kategori <= 0 || !nama_alat || !kondisi || isNaN(stok) || stok < 0 || !lokasi) {
      return res.status(400).json({ error: "Semua field wajib diisi dengan benar" });
    }

    const kategoriCheck = await pool.query("SELECT id_kategori FROM kategori_alat WHERE id_kategori = $1", [id_kategori]);
    if (kategoriCheck.rows.length === 0) {
      return res.status(400).json({ error: "Kategori tidak ditemukan di database" });
    }

    const result = await pool.query(
      "UPDATE alat SET id_kategori = $1, nama_alat = $2, kondisi = $3, stok = $4, lokasi = $5 WHERE id_alat = $6 RETURNING *",
      [id_kategori, nama_alat, kondisi, stok, lokasi, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Data alat tidak ditemukan" });
    }

    const updated = await pool.query(
      "SELECT alat.*, kategori_alat.nama_kategori FROM alat LEFT JOIN kategori_alat ON alat.id_kategori = kategori_alat.id_kategori WHERE alat.id_alat = $1",
      [id]
    );

    res.status(200).json({
      message: "Data alat berhasil diperbarui",
      data: updated.rows[0] || result.rows[0],
    });
  } catch (error) {
    console.error("Gagal memperbarui data alat:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({ error: "Kategori tidak valid" });
    }
    res.status(500).json({ error: "Terjadi kesalahan saat memperbarui data alat" });
  }
});

router.delete("/:id_alat", async (req, res) => {
  const id_alat = parseInt(req.params.id_alat, 10);
  if (!Number.isSafeInteger(id_alat) || id_alat <= 0) {
    return res.status(400).json({ error: "ID alat tidak valid" });
  }

  try {
    const existing = await pool.query(
      "SELECT id_alat FROM alat WHERE id_alat = $1",
      [id_alat]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Data alat tidak ditemukan" });
    }

    const riwayat = await pool.query(
      "SELECT id_peminjaman FROM peminjaman WHERE id_alat = $1 LIMIT 1",
      [id_alat]
    );
    if (riwayat.rows.length > 0) {
      return res.status(400).json({
        error: "Alat tidak dapat dihapus karena masih memiliki riwayat peminjaman.",
      });
    }

    const result = await pool.query(
      "DELETE FROM alat WHERE id_alat = $1 RETURNING *",
      [id_alat]
    );
    res.status(200).json({
      message: "Data alat berhasil dihapus",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menghapus data alat:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({
        error: "Alat tidak dapat dihapus karena masih memiliki riwayat peminjaman.",
      });
    }
    res.status(500).json({ error: "Terjadi kesalahan saat menghapus data alat" });
  }
});

module.exports = router;