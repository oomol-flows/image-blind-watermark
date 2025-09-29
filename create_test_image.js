const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Create a simple test image
const canvas = createCanvas(400, 300);
const ctx = canvas.getContext('2d');

// Fill background with a gradient
const gradient = ctx.createLinearGradient(0, 0, 400, 300);
gradient.addColorStop(0, '#4a90e2');
gradient.addColorStop(1, '#7b68ee');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 400, 300);

// Add some text
ctx.fillStyle = 'white';
ctx.font = 'bold 30px Arial';
ctx.textAlign = 'center';
ctx.fillText('Test Image', 200, 150);

ctx.font = '16px Arial';
ctx.fillText('For Watermark Testing', 200, 180);

// Add some geometric shapes
ctx.strokeStyle = 'rgba(255,255,255,0.5)';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(100, 100, 50, 0, 2 * Math.PI);
ctx.stroke();

ctx.fillStyle = 'rgba(255,255,255,0.3)';
ctx.fillRect(300, 80, 60, 40);

// Save the image
const buffer = canvas.toBuffer('image/png');
const outputPath = '/oomol-driver/oomol-storage/test_image.png';
fs.writeFileSync(outputPath, buffer);

console.log(`Test image created at: ${outputPath}`);