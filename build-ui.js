/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const srcHtmlPath = path.join(srcDir, 'ui.html');
const srcCssPath = path.join(srcDir, 'ui.css');
const srcJsPath = path.join(srcDir, 'ui.js');
const destHtmlPath = path.join(__dirname, 'ui.html');

function bundle() {
  try {
    if (!fs.existsSync(srcHtmlPath)) {
      console.error(`Error: ${srcHtmlPath} does not exist.`);
      return;
    }
    if (!fs.existsSync(srcCssPath)) {
      console.error(`Error: ${srcCssPath} does not exist.`);
      return;
    }
    if (!fs.existsSync(srcJsPath)) {
      console.error(`Error: ${srcJsPath} does not exist.`);
      return;
    }

    let html = fs.readFileSync(srcHtmlPath, 'utf8');
    const css = fs.readFileSync(srcCssPath, 'utf8');
    const js = fs.readFileSync(srcJsPath, 'utf8');

    // Inline the CSS file
    html = html.replace(/<link rel="stylesheet" href="ui\.css"[^>]*>/i, `<style>\n${css}\n</style>`);

    // Inline the JS file
    html = html.replace(/<script src="ui\.js"[^>]*><\/script>/i, `<script>\n${js}\n</script>`);

    fs.writeFileSync(destHtmlPath, html, 'utf8');
    console.log(`[${new Date().toLocaleTimeString()}] Successfully bundled ui.html`);
  } catch (err) {
    console.error('Error bundling ui.html:', err.message);
  }
}

// Initial bundle
bundle();

// Watch for changes if --watch flag is passed
if (process.argv.includes('--watch')) {
  console.log('Watching for changes in src/ui.html, src/ui.css, and src/ui.js...');
  
  let timeout;
  const watchCallback = (event, filename) => {
    if (filename && (filename.endsWith('.html') || filename.endsWith('.css') || filename.endsWith('.js'))) {
      clearTimeout(timeout);
      timeout = setTimeout(bundle, 100);
    }
  };

  fs.watch(srcDir, watchCallback);
}
