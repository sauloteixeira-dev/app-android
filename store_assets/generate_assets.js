const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, '../www/assets');
const OUT_DIR = __dirname;
const ANDROID_RES = path.join(__dirname, '../android/app/src/main/res');

// Colors
const BG_COLOR = '#2b1055'; // Deep purple
const ACCENT_COLOR = '#ffd700'; // Gold

async function generateIcon() {
    console.log('Generating Icon...');

    // Create background
    const bg = await sharp({
        create: {
            width: 512,
            height: 512,
            channels: 4,
            background: { r: 43, g: 16, b: 85, alpha: 1 } // #2b1055
        }
    }).png().toBuffer();

    // Load and resize SVG asset (key.svg)
    // We'll use a simple SVG string for the "G" logo instead of relying on file
    const svgLogo = `
    <svg width="300" height="300" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
        <circle cx="150" cy="150" r="140" fill="none" stroke="${ACCENT_COLOR}" stroke-width="20" />
        <text x="50%" y="60%" font-size="200" text-anchor="middle" fill="${ACCENT_COLOR}" font-family="Arial, sans-serif" font-weight="bold">G</text>
    </svg>
    `;

    // Composite
    const iconBuffer = await sharp(bg)
        .composite([{ input: Buffer.from(svgLogo), gravity: 'center' }])
        .png()
        .toBuffer();

    // Save 512x512
    await sharp(iconBuffer).toFile(path.join(OUT_DIR, 'icon_512.png'));
    console.log('Saved icon_512.png');

    return iconBuffer;
}

async function generateAndroidIcons(iconBuffer) {
    console.log('Generating Android Icons...');

    const sizes = {
        'mipmap-mdpi': 48,
        'mipmap-hdpi': 72,
        'mipmap-xhdpi': 96,
        'mipmap-xxhdpi': 144,
        'mipmap-xxxhdpi': 192
    };

    for (const [folder, size] of Object.entries(sizes)) {
        const folderPath = path.join(ANDROID_RES, folder);
        if (fs.existsSync(folderPath)) {
            // Square icon
            await sharp(iconBuffer)
                .resize(size, size)
                .toFile(path.join(folderPath, 'ic_launcher.png'));

            // Round icon (simple circle mask)
            const circleMask = Buffer.from(
                `<svg><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="black"/></svg>`
            );

            await sharp(iconBuffer)
                .resize(size, size)
                .composite([{ input: circleMask, blend: 'dest-in' }])
                .toFile(path.join(folderPath, 'ic_launcher_round.png'));

            console.log(`Saved ${folder} (${size}x${size})`);
        }
    }
}

async function generateFeatureGraphic() {
    console.log('Generating Feature Graphic...');

    // Create background gradient (simulated with composite)
    const width = 1024;
    const height = 500;

    const bg = await sharp({
        create: {
            width: width,
            height: height,
            channels: 4,
            background: { r: 26, g: 33, b: 62, alpha: 1 } // #1a213e
        }
    }).png().toBuffer();

    const svgContent = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <text x="50%" y="50%" font-size="120" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-weight="900" dy=".3em">GRAVITY FIND</text>
        <circle cx="100" cy="100" r="40" fill="${ACCENT_COLOR}" opacity="0.5" />
        <rect x="800" y="300" width="80" height="80" fill="#ff00ff" opacity="0.5" />
        <polygon points="200,400 250,480 150,480" fill="#00ffff" opacity="0.5" />
    </svg>
    `;

    await sharp(bg)
        .composite([{ input: Buffer.from(svgContent) }])
        .png()
        .toFile(path.join(OUT_DIR, 'feature_graphic.png'));

    console.log('Saved feature_graphic.png');
}

async function main() {
    try {
        const iconBuffer = await generateIcon();
        await generateAndroidIcons(iconBuffer);
        await generateFeatureGraphic();
        console.log('All assets generated successfully!');
    } catch (error) {
        console.error('Error generating assets:', error);
    }
}

main();
