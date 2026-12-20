# Application icon provenance

All PNG, ICO, ICNS and platform icon derivatives in this directory come from the repository-owned vector source `frontend/app-icon.svg`. The 映桥 mark uses a white bridge arch and a mint path on a green background. The desktop, tray, NSIS installer, web favicon and application header share this design.

Generated with the installed official Tauri CLI:

```powershell
# frontend
npx tauri icon app-icon.svg --output ../crates/desktop/icons
```

The SVG is the editable source. Regenerate derivatives when changing it; do not edit individual raster sizes. Browser QA screenshots are verification artifacts and are not application assets.
