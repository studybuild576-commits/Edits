import { useState, useRef, useEffect } from 'react';
import * as fabric from 'fabric';
import { jsPDF } from 'jspdf';
import { saveAs } from 'file-saver';
import './App.css';

function App() {
  const [canvas, setCanvas] = useState(null);
  const [activeImage, setActiveImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fabricCanvas = new fabric.Canvas('canvas', {
      width: 800,
      height: 600,
      backgroundColor: '#f0f0f0'
    });
    setCanvas(fabricCanvas);

    return () => {
      fabricCanvas.dispose();
    };
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      fabric.Image.fromURL(event.target.result, (img) => {
        canvas.clear();
        canvas.setBackgroundColor('#f0f0f0', canvas.renderAll.bind(canvas));
        
        img.scaleToWidth(Math.min(img.width, 700));
        img.scaleToHeight(Math.min(img.height, 500));
        img.set({
          left: 100,
          top: 50,
          selectable: true,
          hasControls: true,
          hasBorders: true
        });
        
        canvas.add(img);
        canvas.setActiveObject(img);
        setActiveImage(img);
        canvas.renderAll();
        setMessage('Image uploaded successfully!');
      });
    };
    reader.readAsDataURL(file);
  };

  const removeBackground = async () => {
    if (!activeImage) {
      setMessage('Please upload an image first');
      return;
    }

    const dataURL = activeImage.toDataURL({ format: 'png' });
    const blob = await (await fetch(dataURL)).blob();
    
    const formData = new FormData();
    formData.append('image', blob, 'image.png');

    setLoading(true);
    setMessage('Removing background...');

    try {
      const response = await fetch('/api/remove-bg', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to remove background');
      }

      const imageBlob = await response.blob();
      const url = URL.createObjectURL(imageBlob);

      fabric.Image.fromURL(url, (img) => {
        canvas.remove(activeImage);
        img.scaleToWidth(Math.min(img.width, 700));
        img.scaleToHeight(Math.min(img.height, 500));
        img.set({
          left: 100,
          top: 50,
          selectable: true,
          hasControls: true,
          hasBorders: true
        });
        canvas.add(img);
        canvas.setActiveObject(img);
        setActiveImage(img);
        canvas.renderAll();
        setMessage('Background removed successfully!');
      });
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addBackground = (color) => {
    if (canvas) {
      canvas.setBackgroundColor(color, canvas.renderAll.bind(canvas));
      setMessage(`Background changed to ${color}`);
    }
  };

  const cropImage = () => {
    if (!activeImage) {
      setMessage('Please select an image first');
      return;
    }

    const cropped = activeImage.toDataURL({
      format: 'png',
      left: activeImage.left,
      top: activeImage.top,
      width: activeImage.width * activeImage.scaleX,
      height: activeImage.height * activeImage.scaleY
    });

    fabric.Image.fromURL(cropped, (img) => {
      canvas.clear();
      canvas.add(img);
      canvas.setActiveObject(img);
      setActiveImage(img);
      canvas.renderAll();
      setMessage('Image cropped!');
    });
  };

  const resizeForDocument = (type) => {
    if (!activeImage) {
      setMessage('Please upload an image first');
      return;
    }

    let width, height;
    if (type === 'passport') {
      width = 35;
      height = 45;
      setMessage('Resized to passport photo size (35x45mm)');
    } else if (type === 'aadhaar') {
      width = 35;
      height = 35;
      setMessage('Resized to Aadhaar photo size (35x35mm)');
    }

    const pixelWidth = width * 11.81;
    const pixelHeight = height * 11.81;

    activeImage.scaleToWidth(pixelWidth);
    activeImage.scaleToHeight(pixelHeight);
    canvas.renderAll();
  };

  const downloadImage = (format) => {
    if (!canvas) return;

    if (format === 'pdf') {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF();
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save('image.pdf');
      setMessage('Downloaded as PDF');
    } else {
      const ext = format.toLowerCase();
      const dataURL = canvas.toDataURL(`image/${ext}`);
      saveAs(dataURL, `image.${ext}`);
      setMessage(`Downloaded as ${format.toUpperCase()}`);
    }
  };

  const clearCanvas = () => {
    if (canvas) {
      canvas.clear();
      canvas.setBackgroundColor('#f0f0f0', canvas.renderAll.bind(canvas));
      setActiveImage(null);
      setMessage('Canvas cleared');
    }
  };

  return (
    <div className="app">
      <header>
        <h1>🎨 Image Editor Pro</h1>
        <p>Remove backgrounds, resize, crop, and convert images</p>
      </header>

      <div className="container">
        <div className="toolbar">
          <div className="tool-section">
            <h3>📁 Upload</h3>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              style={{ display: 'none' }}
            />
            <button onClick={() => fileInputRef.current.click()}>
              Choose Image
            </button>
            <button onClick={clearCanvas} className="secondary">Clear Canvas</button>
          </div>

          <div className="tool-section">
            <h3>🎭 Background</h3>
            <button onClick={removeBackground} disabled={loading}>
              {loading ? 'Processing...' : 'Remove Background'}
            </button>
            <div className="color-buttons">
              <button onClick={() => addBackground('#ffffff')} style={{background: '#fff', border: '1px solid #ccc'}}>White</button>
              <button onClick={() => addBackground('#ff0000')} style={{background: '#f00'}}>Red</button>
              <button onClick={() => addBackground('#0000ff')} style={{background: '#00f'}}>Blue</button>
              <button onClick={() => addBackground('#00ff00')} style={{background: '#0f0'}}>Green</button>
            </div>
          </div>

          <div className="tool-section">
            <h3>📐 Document Resize</h3>
            <button onClick={() => resizeForDocument('passport')}>
              Passport Size
            </button>
            <button onClick={() => resizeForDocument('aadhaar')}>
              Aadhaar Size
            </button>
          </div>

          <div className="tool-section">
            <h3>✂️ Edit</h3>
            <button onClick={cropImage}>Crop to Selection</button>
          </div>

          <div className="tool-section">
            <h3>💾 Download</h3>
            <button onClick={() => downloadImage('png')}>PNG</button>
            <button onClick={() => downloadImage('jpeg')}>JPEG</button>
            <button onClick={() => downloadImage('pdf')}>PDF</button>
          </div>
        </div>

        <div className="canvas-container">
          <canvas id="canvas" ref={canvasRef}></canvas>
          {message && <div className="message">{message}</div>}
        </div>
      </div>

      <div className="instructions">
        <h3>ℹ️ How to Use:</h3>
        <ul>
          <li><strong>Upload:</strong> Click "Choose Image" to upload your photo</li>
          <li><strong>Edit:</strong> Drag corners to resize, drag image to move</li>
          <li><strong>Crop:</strong> Resize the image to desired area and click "Crop to Selection"</li>
          <li><strong>Stretch:</strong> Use corner handles to stretch in any direction</li>
          <li><strong>Background:</strong> Remove background or add solid colors</li>
          <li><strong>Document Resize:</strong> Quick resize for passport or Aadhaar photos</li>
          <li><strong>Download:</strong> Save in PNG, JPEG, or PDF format</li>
        </ul>
      </div>
    </div>
  );
}

export default App;
