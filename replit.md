# Image Editor Pro

A powerful web-based image editing tool built with React and Fabric.js.

## Features

1. **Image Upload** - Upload and edit images from your device
2. **Background Removal** - Remove image backgrounds using Remove.bg API
3. **Background Colors** - Add solid color backgrounds (White, Red, Blue, Green)
4. **Format Conversion** - Download images as PNG, JPEG, or PDF
5. **Document Resize** - Quick resize for:
   - Passport photos (35x45mm)
   - Aadhaar card photos (35x35mm)
6. **Image Editing**:
   - Crop images
   - Stretch/resize using corner handles
   - Drag to move images
   - Scale proportionally

## Tech Stack

- **Frontend**: React + Vite
- **Image Manipulation**: Fabric.js v6
- **PDF Generation**: jsPDF
- **Backend**: Express.js v5
- **API**: Remove.bg (background removal)

## Setup

### Background Removal API (Optional)

To use background removal feature, add your Remove.bg API key:
1. Go to https://remove.bg/api to get a free API key
2. Add it to Replit Secrets as `REMOVE_BG_API_KEY`

Without the API key, all other features will still work.

## Project Structure

```
├── frontend/          # React frontend
│   ├── src/
│   │   ├── App.jsx   # Main image editor
│   │   └── App.css   # Styles
│   └── dist/         # Built frontend
├── server.js         # Express backend
└── package.json      # Dependencies
```

## Running Locally

```bash
npm install
cd frontend && npm install && cd ..
npm run build
npm start
```

## Deployment

The app is configured for Replit Autoscale deployment:
- Build command: `npm run build`
- Run command: `node server.js`
- Server runs on port 5000

## Usage Instructions

1. Click "Choose Image" to upload a photo
2. Drag corners to resize/stretch the image
3. Use "Crop to Selection" to crop the current view
4. Click "Remove Background" to remove the background (requires API key)
5. Add solid color backgrounds with color buttons
6. Use "Passport Size" or "Aadhaar Size" for document photos
7. Download in PNG, JPEG, or PDF format

## Recent Changes

- Initial project setup (Oct 5, 2025)
- Implemented full image editing suite
- Added Express v5 backend for API integration
- Configured for Replit deployment
