const express = require('express');
const cors = require("cors");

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
app.use('/api/status_kembali', kategoriRoutes);
  
app.listen(port, (err) => {
  if (err) {
    console.error("Error starting server:", err);
    return;
  }
  console.log(`Server is running on http://localhost:${port}`);
});
 