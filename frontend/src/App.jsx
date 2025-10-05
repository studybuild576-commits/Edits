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
  const [theme, setTheme] = useState('purple');
  const [customWidth, setCustomWidth] = useState('');
  const [customHeight, setCustomHeight] = useState('');
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const bgImageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const videoRef = useRef(null);
  const [chromaKeyColor, setChromaKeyColor] = useState('green');

  useEffect(() => {
    const fabricCanvas = new fabric.Canvas('canvas', {
      width: 900,
      height: 650,
      backgroundColor: '#ffffff'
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
      fabric.Image.fromURL(event.target.result).then((img) => {
        const maxWidth = 800;
        const maxHeight = 550;
        
        if (img.width > maxWidth) {
          img.scaleToWidth(maxWidth);
        }
        if (img.height > maxHeight) {
          img.scaleToHeight(maxHeight);
        }
        
        img.set({
          left: 50,
          top: 50,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false
        });
        
        canvas.add(img);
        canvas.setActiveObject(img);
        setActiveImage(img);
        canvas.renderAll();
        setMessage('✅ Image uploaded successfully!');
      });
    };
    reader.readAsDataURL(file);
  };

  const removeBackground = async () => {
    if (!activeImage) {
      setMessage('⚠️ Please upload an image first');
      return;
    }

    const dataURL = activeImage.toDataURL({ format: 'png' });
    const blob = await (await fetch(dataURL)).blob();
    
    const formData = new FormData();
    formData.append('image', blob, 'image.png');

    setLoading(true);
    setMessage('🔄 Removing background...');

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

      fabric.Image.fromURL(url).then((img) => {
        canvas.remove(activeImage);
        
        img.set({
          left: 50,
          top: 50,
          selectable: true,
          hasControls: true,
          hasBorders: true
        });
        
        canvas.add(img);
        canvas.setActiveObject(img);
        setActiveImage(img);
        canvas.renderAll();
        setMessage('✅ Background removed successfully!');
      });
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addSolidBackground = (color) => {
    if (canvas) {
      canvas.setBackgroundColor(color, canvas.renderAll.bind(canvas));
      setMessage(`✅ Background color: ${color}`);
    }
  };

  const addBackgroundImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      fabric.Image.fromURL(event.target.result).then((img) => {
        img.scaleToWidth(canvas.width);
        img.scaleToHeight(canvas.height);
        
        canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas), {
          scaleX: canvas.width / img.width,
          scaleY: canvas.height / img.height
        });
        
        setMessage('✅ Background image added!');
      });
    };
    reader.readAsDataURL(file);
  };

  const addPresetWallpaper = (type) => {
    if (!canvas) return;

    const gradientConfigs = {
      sunset: { colors: ['#ff6b6b', '#feca57'] },
      ocean: { colors: ['#0077be', '#4dd0e1'] },
      forest: { colors: ['#00b894', '#55efc4'] },
      royal: { colors: ['#6c5ce7', '#a29bfe'] },
      fire: { colors: ['#d63031', '#fd79a8'] }
    };

    const config = gradientConfigs[type];
    if (config) {
      const gradient = new fabric.Gradient({
        type: 'linear',
        coords: {
          x1: 0,
          y1: 0,
          x2: canvas.width,
          y2: canvas.height
        },
        colorStops: [
          { offset: 0, color: config.colors[0] },
          { offset: 1, color: config.colors[1] }
        ]
      });

      canvas.setBackgroundColor(gradient, canvas.renderAll.bind(canvas));
      setMessage(`✅ ${type.charAt(0).toUpperCase() + type.slice(1)} wallpaper applied!`);
    }
  };

  const cropToSelection = () => {
    if (!activeImage) {
      setMessage('⚠️ Please select an image first');
      return;
    }

    const cropped = activeImage.toDataURL({ format: 'png' });
    
    fabric.Image.fromURL(cropped).then((img) => {
      canvas.clear();
      canvas.setBackgroundColor('#ffffff', canvas.renderAll.bind(canvas));
      canvas.add(img);
      canvas.setActiveObject(img);
      setActiveImage(img);
      canvas.renderAll();
      setMessage('✅ Image cropped!');
    });
  };

  const resizeToCustom = () => {
    if (!activeImage) {
      setMessage('⚠️ Please select an image first');
      return;
    }

    const width = parseInt(customWidth);
    const height = parseInt(customHeight);

    if (width && height && width > 0 && height > 0) {
      activeImage.scaleToWidth(width);
      activeImage.scaleToHeight(height);
      canvas.renderAll();
      setMessage(`✅ Resized to ${width}x${height}px`);
    } else {
      setMessage('⚠️ Enter valid width and height');
    }
  };

  const resizeToDocument = (type) => {
    if (!activeImage) {
      setMessage('⚠️ Please upload an image first');
      return;
    }

    const presets = {
      passport: { width: 413, height: 531, name: 'Passport (35x45mm)' },
      aadhaar: { width: 413, height: 413, name: 'Aadhaar (35x35mm)' },
      pan: { width: 354, height: 236, name: 'PAN Card' },
      voter: { width: 354, height: 236, name: 'Voter ID' },
      license: { width: 336, height: 212, name: 'Driving License' }
    };

    const preset = presets[type];
    if (preset) {
      activeImage.scaleToWidth(preset.width);
      activeImage.scaleToHeight(preset.height);
      canvas.renderAll();
      setMessage(`✅ Resized to ${preset.name}`);
    }
  };

  const createIDCard = (type) => {
    canvas.clear();
    canvas.setBackgroundColor('#ffffff', canvas.renderAll.bind(canvas));

    const templates = {
      basic: { bg: '#e3f2fd', title: 'ID CARD' },
      corporate: { bg: '#f5f5f5', title: 'EMPLOYEE ID' },
      student: { bg: '#fff3e0', title: 'STUDENT ID' },
      member: { bg: '#f3e5f5', title: 'MEMBERSHIP CARD' }
    };

    const template = templates[type];
    
    const cardBg = new fabric.Rect({
      left: 100,
      top: 100,
      fill: template.bg,
      width: 350,
      height: 220,
      rx: 10,
      ry: 10,
      stroke: '#666',
      strokeWidth: 2
    });

    const title = new fabric.Text(template.title, {
      left: 180,
      top: 120,
      fontSize: 24,
      fontWeight: 'bold',
      fill: '#333'
    });

    const photoPlaceholder = new fabric.Rect({
      left: 130,
      top: 160,
      fill: '#ddd',
      width: 80,
      height: 100,
      stroke: '#999',
      strokeWidth: 1
    });

    const nameLine = new fabric.Text('Name: _____________', {
      left: 230,
      top: 170,
      fontSize: 14,
      fill: '#555'
    });

    const idLine = new fabric.Text('ID: _______________', {
      left: 230,
      top: 200,
      fontSize: 14,
      fill: '#555'
    });

    canvas.add(cardBg, title, photoPlaceholder, nameLine, idLine);
    canvas.renderAll();
    setMessage(`✅ ${template.title} template created! Add your photo now.`);
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    
    videoRef.current = video;
    
    video.addEventListener('loadeddata', () => {
      video.currentTime = 0.1;
    });

    video.addEventListener('seeked', () => {
      processVideoFrame();
    });

    video.load();
    setMessage('✅ Video loading... Please wait');
  };

  const processVideoFrame = () => {
    const video = videoRef.current;
    if (!video) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const ctx = tempCanvas.getContext('2d');
    
    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
    
    const imageData = ctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const data = imageData.data;
    
    const threshold = 100;
    
    if (chromaKeyColor === 'green') {
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        if (g > r + threshold && g > b + threshold) {
          data[i + 3] = 0;
        }
      }
    } else if (chromaKeyColor === 'blue') {
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        if (b > r + threshold && b > g + threshold) {
          data[i + 3] = 0;
        }
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const processedDataURL = tempCanvas.toDataURL();
    
    fabric.Image.fromURL(processedDataURL).then((img) => {
      const maxWidth = 800;
      const maxHeight = 550;
      
      if (img.width > maxWidth) {
        img.scaleToWidth(maxWidth);
      }
      if (img.height > maxHeight) {
        img.scaleToHeight(maxHeight);
      }
      
      img.set({
        left: 50,
        top: 50,
        selectable: true,
        hasControls: true,
        hasBorders: true
      });
      
      canvas.add(img);
      canvas.setActiveObject(img);
      setActiveImage(img);
      canvas.renderAll();
      setMessage(`✅ Video frame processed with ${chromaKeyColor} screen removed!`);
    });
  };

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    setMessage(`✅ Theme changed to ${newTheme}`);
  };

  const downloadImage = (format) => {
    if (!canvas) return;

    const formats = {
      png: () => {
        const dataURL = canvas.toDataURL({ format: 'png', quality: 1 });
        saveAs(dataURL, 'image.png');
      },
      jpeg: () => {
        const dataURL = canvas.toDataURL({ format: 'jpeg', quality: 0.9 });
        saveAs(dataURL, 'image.jpg');
      },
      webp: () => {
        const dataURL = canvas.toDataURL({ format: 'webp', quality: 0.9 });
        saveAs(dataURL, 'image.webp');
      },
      pdf: () => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [canvas.width, canvas.height]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save('image.pdf');
      },
      svg: () => {
        const svg = canvas.toSVG();
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        saveAs(blob, 'image.svg');
      }
    };

    if (formats[format]) {
      formats[format]();
      setMessage(`✅ Downloaded as ${format.toUpperCase()}`);
    }
  };

  const clearCanvas = () => {
    if (canvas) {
      canvas.clear();
      canvas.setBackgroundColor('#ffffff', canvas.renderAll.bind(canvas));
      setActiveImage(null);
      setMessage('✅ Canvas cleared');
    }
  };

  const flipImage = (direction) => {
    if (!activeImage) {
      setMessage('⚠️ Please select an image first');
      return;
    }

    if (direction === 'horizontal') {
      activeImage.set('flipX', !activeImage.flipX);
    } else {
      activeImage.set('flipY', !activeImage.flipY);
    }
    
    canvas.renderAll();
    setMessage(`✅ Flipped ${direction}ly`);
  };

  const rotateImage = (angle) => {
    if (!activeImage) {
      setMessage('⚠️ Please select an image first');
      return;
    }

    const currentAngle = activeImage.angle || 0;
    activeImage.rotate(currentAngle + angle);
    canvas.renderAll();
    setMessage(`✅ Rotated ${angle}°`);
  };

  return (
    <div className={`app theme-${theme}`}>
      <header>
        <h1>🎨 Advanced Image Editor Pro</h1>
        <p>Professional image editing with ID card maker & wallpapers</p>
        
        <div className="theme-switcher">
          <button onClick={() => changeTheme('purple')} className={theme === 'purple' ? 'active' : ''}>Purple</button>
          <button onClick={() => changeTheme('blue')} className={theme === 'blue' ? 'active' : ''}>Blue</button>
          <button onClick={() => changeTheme('green')} className={theme === 'green' ? 'active' : ''}>Green</button>
          <button onClick={() => changeTheme('dark')} className={theme === 'dark' ? 'active' : ''}>Dark</button>
        </div>
      </header>

      <div className="container">
        <div className="sidebar">
          <div className="tool-section">
            <h3>📁 Upload</h3>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              style={{ display: 'none' }}
            />
            <button onClick={() => fileInputRef.current.click()} className="primary">
              Upload Image
            </button>
            <button onClick={clearCanvas} className="secondary">Clear All</button>
          </div>

          <div className="tool-section">
            <h3>🎭 Background Removal</h3>
            <button onClick={removeBackground} disabled={loading} className="danger">
              {loading ? '⏳ Processing...' : '🗑️ Remove BG'}
            </button>
            <small>Needs API key in Secrets</small>
          </div>

          <div className="tool-section">
            <h3>🎬 Video Chroma Key</h3>
            <input
              type="file"
              ref={videoInputRef}
              onChange={handleVideoUpload}
              accept="video/*"
              style={{ display: 'none' }}
            />
            <button onClick={() => videoInputRef.current.click()} className="primary">
              📹 Upload Video
            </button>
            <div className="chroma-select">
              <label>Screen Color:</label>
              <select value={chromaKeyColor} onChange={(e) => setChromaKeyColor(e.target.value)}>
                <option value="green">🟢 Green Screen</option>
                <option value="blue">🔵 Blue Screen</option>
              </select>
            </div>
            <small>Removes green/blue background from video frame</small>
          </div>

          <div className="tool-section">
            <h3>🎨 Solid Colors</h3>
            <div className="color-grid">
              <button onClick={() => addSolidBackground('#ffffff')} style={{background: '#fff', border: '2px solid #ccc'}} title="White"></button>
              <button onClick={() => addSolidBackground('#000000')} style={{background: '#000'}} title="Black"></button>
              <button onClick={() => addSolidBackground('#ff0000')} style={{background: '#f00'}} title="Red"></button>
              <button onClick={() => addSolidBackground('#00ff00')} style={{background: '#0f0'}} title="Green"></button>
              <button onClick={() => addSolidBackground('#0000ff')} style={{background: '#00f'}} title="Blue"></button>
              <button onClick={() => addSolidBackground('#ffff00')} style={{background: '#ff0'}} title="Yellow"></button>
              <button onClick={() => addSolidBackground('#ff00ff')} style={{background: '#f0f'}} title="Pink"></button>
              <button onClick={() => addSolidBackground('#00ffff')} style={{background: '#0ff'}} title="Cyan"></button>
            </div>
          </div>

          <div className="tool-section">
            <h3>🖼️ Wallpapers</h3>
            <button onClick={() => addPresetWallpaper('sunset')}>🌅 Sunset</button>
            <button onClick={() => addPresetWallpaper('ocean')}>🌊 Ocean</button>
            <button onClick={() => addPresetWallpaper('forest')}>🌲 Forest</button>
            <button onClick={() => addPresetWallpaper('royal')}>👑 Royal</button>
            <button onClick={() => addPresetWallpaper('fire')}>🔥 Fire</button>
            
            <input
              type="file"
              ref={bgImageInputRef}
              onChange={addBackgroundImage}
              accept="image/*"
              style={{ display: 'none' }}
            />
            <button onClick={() => bgImageInputRef.current.click()} className="secondary">
              📷 Custom Image
            </button>
          </div>

          <div className="tool-section">
            <h3>📐 Custom Size</h3>
            <div className="size-inputs">
              <input
                type="number"
                placeholder="Width (px)"
                value={customWidth}
                onChange={(e) => setCustomWidth(e.target.value)}
              />
              <input
                type="number"
                placeholder="Height (px)"
                value={customHeight}
                onChange={(e) => setCustomHeight(e.target.value)}
              />
            </div>
            <button onClick={resizeToCustom}>Apply Size</button>
          </div>

          <div className="tool-section">
            <h3>📄 Document Sizes</h3>
            <button onClick={() => resizeToDocument('passport')}>🛂 Passport</button>
            <button onClick={() => resizeToDocument('aadhaar')}>🆔 Aadhaar</button>
            <button onClick={() => resizeToDocument('pan')}>💳 PAN Card</button>
            <button onClick={() => resizeToDocument('voter')}>🗳️ Voter ID</button>
            <button onClick={() => resizeToDocument('license')}>🚗 License</button>
          </div>

          <div className="tool-section">
            <h3>🎴 ID Card Maker</h3>
            <button onClick={() => createIDCard('basic')}>📇 Basic ID</button>
            <button onClick={() => createIDCard('corporate')}>💼 Corporate</button>
            <button onClick={() => createIDCard('student')}>🎓 Student</button>
            <button onClick={() => createIDCard('member')}>⭐ Member</button>
          </div>

          <div className="tool-section">
            <h3>✂️ Edit Tools</h3>
            <button onClick={cropToSelection}>✂️ Crop</button>
            <button onClick={() => flipImage('horizontal')}>↔️ Flip H</button>
            <button onClick={() => flipImage('vertical')}>↕️ Flip V</button>
            <div className="rotate-btns">
              <button onClick={() => rotateImage(-90)}>⟲ -90°</button>
              <button onClick={() => rotateImage(90)}>⟳ +90°</button>
            </div>
          </div>

          <div className="tool-section">
            <h3>💾 Download</h3>
            <button onClick={() => downloadImage('png')}>PNG</button>
            <button onClick={() => downloadImage('jpeg')}>JPEG</button>
            <button onClick={() => downloadImage('webp')}>WebP</button>
            <button onClick={() => downloadImage('pdf')}>PDF</button>
            <button onClick={() => downloadImage('svg')}>SVG</button>
          </div>
        </div>

        <div className="canvas-area">
          <canvas id="canvas" ref={canvasRef}></canvas>
          {message && <div className="status-message">{message}</div>}
        </div>
      </div>

      <div className="help-section">
        <details>
          <summary>ℹ️ How to Use (सहायता)</summary>
          <ul>
            <li><strong>Upload:</strong> अपनी photo upload करें</li>
            <li><strong>Remove BG:</strong> Background हटाने के लिए (API key चाहिए)</li>
            <li><strong>Solid Colors:</strong> कोई भी solid color background add करें</li>
            <li><strong>Wallpapers:</strong> Beautiful gradient wallpapers या custom image</li>
            <li><strong>Custom Size:</strong> अपनी मनचाही width और height डालें</li>
            <li><strong>Document Sizes:</strong> Passport, Aadhaar, PAN आदि के लिए ready sizes</li>
            <li><strong>ID Card Maker:</strong> Professional ID cards बनाएं, फिर अपनी photo add करें</li>
            <li><strong>Edit Tools:</strong> Crop, Flip, Rotate करें</li>
            <li><strong>Download:</strong> PNG, JPEG, WebP, PDF, या SVG में save करें</li>
            <li><strong>Drag & Resize:</strong> Image को drag करें, corners से resize करें</li>
          </ul>
        </details>
      </div>
    </div>
  );
}

export default App;
