const express = require('express');
const cors = require("cors");
const pool = require('./db');

const app = express();
const port = 3000;

app.use(cors());

app.use(express.json());

const productRoutes = require('./alat.routes.js');
const kategoriRoutes = require('./kategori.routes');
const peminjamanRoutes = require('./peminjaman.routes');

app.get('/', (req, res) => {
  res.send('Selamat datang di API Peminjaman Alat');
});

//peminjaman
app.use('/api/peminjaman', peminjamanRoutes);

//alat
app.use('/api/alat', productRoutes);


// kategori_alat
app.use('/api/kategori', kategoriRoutes);

//status_kembali
app.get('/api/status_kembali', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT enumlabel FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = 'status_kembali' ORDER BY enumsortorder"
    );
    res.status(200).json({
      message: "Data status kembali berhasil diambil",
      data: result.rows.map((row) => row.enumlabel),
    });
  } catch (error) {
    console.error("Gagal mengambil status kembali:", error.message);
    res.status(500).json({ error: "Terjadi kesalahan saat mengambil status kembali" });
  }
});
  
app.listen(port, (err) => {
  if (err) {
    console.error("Error starting server:", err);
    return;
  }
  console.log(`Server is running on http://localhost:${port}`);
});
 