const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ];
    if (allowedTypes.includes(file.mimetype) ||
        file.originalname.match(/\.(xlsx|xls|csv)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel and CSV files are allowed.'), false);
    }
  }
});

// Serve uploaded CSV for employee data
app.get('/uploads/:filename', (req, res) => {
  const filePath = path.join(uploadsDir, req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'File not found.' });
  }
});

// List uploaded files
app.get('/api/uploads', (req, res) => {
  fs.readdir(uploadsDir, (err, files) => {
    if (err) {
      return res.status(500).json({ error: 'Could not list files.' });
    }
    const fileList = files
      .filter(f => !f.startsWith('.'))
      .map(f => ({
        name: f,
        size: fs.statSync(path.join(uploadsDir, f)).size
      }));
    res.json({ files: fileList });
  });
});

// Handle file uploads
app.post('/upload', upload.array('files', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files were uploaded.' });
  }
  res.json({
    files: req.files.map(file => ({
      fieldname: file.fieldname,
      originalname: file.originalname,
      size: file.size
    }))
  });
});

// Handle file deletion
app.post('/delete', (req, res) => {
  const { filename } = req.body;
  if (!filename) {
    return res.status(400).json({ error: 'Filename is required.' });
  }

  // Prevent path traversal
  const safeName = path.basename(filename);
  const filePath = path.join(uploadsDir, safeName);

  fs.unlink(filePath, (err) => {
    if (err) {
      console.error(`Error deleting file ${safeName}:`, err.message);
      return res.status(500).json({ error: 'File deletion failed.' });
    }
    console.log(`File ${safeName} deleted successfully.`);
    res.json({ message: 'File deleted successfully.' });
  });
});

// Generate report placeholder (replaces old .exe runner)
app.get('/api/generate-report', (req, res) => {
  // Placeholder — in the future, connect to a Python script or processing pipeline
  console.log('Report generation requested...');
  setTimeout(() => {
    res.json({
      message: 'Report generated successfully.',
      timestamp: new Date().toISOString()
    });
  }, 2000);
});

// Graceful shutdown
app.post('/shutdown', (req, res) => {
  res.json({ message: 'Shutdown signal received.' });
  console.log('Shutdown signal received. Server will continue running.');
});

// Start server
app.listen(PORT, () => {
  console.log(`✓ Productivity Matrix server running at http://localhost:${PORT}`);
});
