const express = require("express");
const router = express.Router();
const pool = require("./db");

router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM kategori_alat ORDER BY id_kategori");
    res.status(200).json({
      message: "Data kategori berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil data kategori:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat mengambil data kategori" });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID kategori tidak valid", message: "ID kategori tidak valid" });
  }

  try {
    const result = await pool.query("SELECT * FROM kategori_alat WHERE id_kategori = $1", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Data kategori tidak ditemukan", message: "Data kategori tidak ditemukan" });
    }
    return res.status(200).json({
      message: "Data kategori berhasil diambil",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengambil data kategori:", error.message);
    return res.status(500).json({ error: "Terjadi kesalahan saat mengambil data kategori", message: "Terjadi kesalahan saat mengambil data kategori" });
  }
});

router.post("/", async (req, res) => {
  const { nama_kategori, deskripsi = "" } = req.body || {};
  if (typeof nama_kategori !== "string" || nama_kategori.trim() === "") {
    return res.status(400).json({ error: "Nama kategori wajib diisi", message: "Nama kategori wajib diisi" });
  }
  if (typeof deskripsi !== "string") {
    return res.status(400).json({ error: "Deskripsi kategori tidak valid", message: "Deskripsi kategori tidak valid" });
  }
  try {
    const result = await pool.query(
      "INSERT INTO kategori_alat (nama_kategori, deskripsi) VALUES ($1, $2) RETURNING id_kategori, nama_kategori, deskripsi",
      [nama_kategori.trim(), deskripsi.trim()]
    );
    res.status(201).json({
      message: "Kategori berhasil ditambahkan",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menambahkan kategori:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat menambahkan kategori", message: "Terjadi kesalahan saat menambahkan kategori" });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nama_kategori, deskripsi = "" } = req.body || {};
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID kategori tidak valid", message: "ID kategori tidak valid" });
  }
  if (typeof nama_kategori !== "string" || nama_kategori.trim() === "") {
    return res.status(400).json({ error: "Nama kategori wajib diisi", message: "Nama kategori wajib diisi" });
  }
  if (typeof deskripsi !== "string") {
    return res.status(400).json({ error: "Deskripsi kategori tidak valid", message: "Deskripsi kategori tidak valid" });
  }
  try {
    const result = await pool.query(
      "UPDATE kategori_alat SET nama_kategori = $1, deskripsi = $2 WHERE id_kategori = $3 RETURNING id_kategori, nama_kategori, deskripsi",
      [nama_kategori.trim(), deskripsi.trim(), id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Data kategori tidak ditemukan", message: "Data kategori tidak ditemukan" });
    }
    res.status(200).json({
      message: "Kategori berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal memperbarui kategori:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat memperbarui kategori", message: "Terjadi kesalahan saat memperbarui kategori" });
  }
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID kategori tidak valid", message: "ID kategori tidak valid" });
  }
  try {
    const existing = await pool.query("SELECT id_kategori FROM kategori_alat WHERE id_kategori = $1", [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Data kategori tidak ditemukan", message: "Data kategori tidak ditemukan" });
    }

    const alatCheck = await pool.query("SELECT id_alat FROM alat WHERE id_kategori = $1 LIMIT 1", [id]);
    if (alatCheck.rows.length > 0) {
      return res.status(400).json({
        error: "Kategori tidak dapat dihapus karena masih digunakan oleh data alat.",
        message: "Kategori tidak dapat dihapus karena masih digunakan oleh data alat.",
      });
    }

    const result = await pool.query(
      "DELETE FROM kategori_alat WHERE id_kategori = $1 RETURNING id_kategori, nama_kategori, deskripsi",
      [id]
    );
    res.status(200).json({
      message: "Kategori berhasil dihapus",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menghapus kategori:", error.message);
    if (error.code === "23503") {
      return res.status(400).json({
        error: "Kategori tidak dapat dihapus karena masih digunakan oleh data alat.",
        message: "Kategori tidak dapat dihapus karena masih digunakan oleh data alat.",
      });
    }
    res.status(500).json({ error: "Terjadi kesalahan saat menghapus kategori", message: "Terjadi kesalahan saat menghapus kategori" });
  }
});

module.exports = router;