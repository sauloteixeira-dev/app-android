/* =========================================================
   GRAVITY FIND – Main Game Logic
   - Uses Matter.js for physics
   - deviceorientation for gravity
   - Pure vanilla JS, no modules, Cordova/Capacitor compatible
   ========================================================= */

// === Matter.js Aliases ===
var Engine = Matter.Engine;
var Render = Matter.Render;
var Runner = Matter.Runner;
var Bodies = Matter.Bodies;
var Body = Matter.Body;
var Composite = Matter.Composite;
var Events = Matter.Events;
var Mouse = Matter.Mouse;
var MouseConstraint = Matter.MouseConstraint;
var Vector = Matter.Vector;

// === Asset Registry ===
// All available game objects with their SVG paths (local, no CDN)
var ASSETS = [
    { name: 'apple', file: 'assets/apple.svg', color: '#e53935' },
    { name: 'key', file: 'assets/key.svg', color: '#ffc107' },
    { name: 'coin', file: 'assets/coin.svg', color: '#ffca28' },
    { name: 'star', file: 'assets/star.svg', color: '#fdd835' },
    { name: 'diamond', file: 'assets/diamond.svg', color: '#42a5f5' },
    { name: 'heart', file: 'assets/heart.svg', color: '#e91e63' },
    { name: 'mushroom', file: 'assets/mushroom.svg', color: '#e53935' },
    { name: 'flower', file: 'assets/flower.svg', color: '#f48fb1' },
    { name: 'gem', file: 'assets/gem.svg', color: '#ab47bc' },
    { name: 'leaf', file: 'assets/leaf.svg', color: '#66bb6a' }
];

// === Level Definitions ===
// Each level defines how many total objects and how many targets to find
var LEVELS = [
    { totalObjects: 8, targetsToFind: 2, label: 'Level 1 – Easy' },
    { totalObjects: 15, targetsToFind: 4, label: 'Level 2 – Medium' },
    { totalObjects: 25, targetsToFind: 6, label: 'Level 3 – Hard' }
];

// === Game State ===
var game = {
    engine: null,
    render: null,
    runner: null,
    mouseConstraint: null,

    currentLevel: 0,        // Index into LEVELS
    targetNames: [],         // Names of items user must find (array of strings)
    foundNames: [],          // Names already found
    physicsBodies: [],       // All spawned collectable bodies
    walls: [],               // Boundary wall bodies

    width: window.innerWidth,
    height: window.innerHeight,
    isRunning: false,
    hintCooldown: false
};

// === DOM Elements ===
var dom = {};
function cacheDom() {
    dom.startScreen = document.getElementById('start-screen');
    dom.startBtn = document.getElementById('start-btn');
    dom.gameHud = document.getElementById('game-hud');
    dom.levelNum = document.getElementById('level-num');
    dom.itemsLeft = document.getElementById('items-left');
    dom.targetList = document.getElementById('target-list');
    dom.hintBtn = document.getElementById('hint-btn');
    dom.victoryModal = document.getElementById('victory-modal');
    dom.victoryTitle = document.getElementById('victory-title');
    dom.victoryMsg = document.getElementById('victory-msg');
    dom.nextLevelBtn = document.getElementById('next-level-btn');
    dom.gameoverModal = document.getElementById('gameover-modal');
    dom.restartBtn = document.getElementById('restart-btn');
    dom.container = document.getElementById('game-container');
}

/* =========================================================
   INITIALIZATION
   ========================================================= */
function initEngine() {
    // Create physics engine
    game.engine = Engine.create({
        enableSleeping: false
    });
    game.engine.gravity.x = 0;
    game.engine.gravity.y = 1;

    // Create renderer
    game.render = Render.create({
        element: dom.container,
        engine: game.engine,
        options: {
            width: game.width,
            height: game.height,
            wireframes: false,
            background: '#1a1a2e',
            pixelRatio: window.devicePixelRatio || 1
        }
    });

    // Create runner
    game.runner = Runner.create();

    // Build invisible boundary walls
    createWalls();

    // Setup mouse/touch interaction
    setupMouseConstraint();

    // Start rendering
    Render.run(game.render);
    Runner.run(game.runner, game.engine);
}

/* =========================================================
   WALLS – Invisible boundaries to keep objects on screen
   ========================================================= */
function createWalls() {
    var t = 60; // wall thickness
    var w = game.width;
    var h = game.height;

    // Remove old walls if any
    if (game.walls.length > 0) {
        Composite.remove(game.engine.world, game.walls);
    }

    game.walls = [
        // Top wall (below the HUD area, ~100px down)
        Bodies.rectangle(w / 2, -t / 2 + 100, w + t * 2, t, {
            isStatic: true,
            render: { visible: false }
        }),
        // Bottom wall
        Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, {
            isStatic: true,
            render: { visible: false }
        }),
        // Left wall
        Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, {
            isStatic: true,
            render: { visible: false }
        }),
        // Right wall
        Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, {
            isStatic: true,
            render: { visible: false }
        })
    ];

    Composite.add(game.engine.world, game.walls);
}

/* =========================================================
   MOUSE / TOUCH CONSTRAINT
   Allows user to drag objects around by applying physics force
   ========================================================= */
function setupMouseConstraint() {
    var mouse = Mouse.create(game.render.canvas);

    // Fix for high-DPI screens
    mouse.pixelRatio = window.devicePixelRatio || 1;

    game.mouseConstraint = MouseConstraint.create(game.engine, {
        mouse: mouse,
        constraint: {
            stiffness: 0.2,
            render: { visible: false }
        }
    });

    Composite.add(game.engine.world, game.mouseConstraint);

    // Keep render in sync with mouse
    game.render.mouse = mouse;

    // Listen for clicks/taps on bodies
    Events.on(game.mouseConstraint, 'mousedown', function (evt) {
        var body = evt.source.body;
        if (!body) return;
        onBodyTapped(body);
    });
}

/* =========================================================
   DEVICE ORIENTATION – Maps real-world tilt to gravity
   ========================================================= */
function handleOrientation(event) {
    if (!game.engine || !game.isRunning) return;

    var beta = event.beta;   // Front-back tilt: -180..180
    var gamma = event.gamma;  // Left-right tilt: -90..90

    if (beta === null || gamma === null) return;

    // Normalize to -1..1 range (45 degrees = full gravity)
    var gx = clamp(gamma / 45, -1, 1);
    var gy = clamp(beta / 45, -1, 1);

    // Apply based on current portrait/landscape
    if (game.height >= game.width) {
        // Portrait mode
        game.engine.gravity.x = gx;
        game.engine.gravity.y = gy;
    } else {
        // Landscape mode
        game.engine.gravity.x = gy;
        game.engine.gravity.y = -gx;
    }
}

function requestOrientationPermission(callback) {
    // iOS 13+ requires explicit permission for DeviceOrientation
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
            .then(function (response) {
                if (response === 'granted') {
                    window.addEventListener('deviceorientation', handleOrientation, true);
                }
                callback();
            })
            .catch(function (err) {
                console.warn('Orientation permission denied:', err);
                callback();
            });
    } else {
        // Android/Desktop – just listen
        window.addEventListener('deviceorientation', handleOrientation, true);
        callback();
    }
}

/* =========================================================
   LEVEL LOADING
   ========================================================= */
function loadLevel(levelIndex) {
    game.currentLevel = levelIndex;
    game.targetNames = [];
    game.foundNames = [];
    game.isRunning = true;

    // Clear previous objects
    clearObjects();

    var config = LEVELS[levelIndex];

    // Pick unique targets
    var shuffledAssets = shuffleArray(ASSETS.slice());
    var targetAssets = shuffledAssets.slice(0, config.targetsToFind);
    game.targetNames = targetAssets.map(function (a) { return a.name; });

    // Build full object list: targets + fillers
    var objectList = [];
    // Add targets first (one body per target)
    for (var i = 0; i < targetAssets.length; i++) {
        objectList.push(targetAssets[i]);
    }
    // Fill remaining with random non-target assets
    var fillerPool = shuffledAssets.slice(config.targetsToFind);
    if (fillerPool.length === 0) fillerPool = ASSETS.slice(); // safety
    for (var j = objectList.length; j < config.totalObjects; j++) {
        objectList.push(fillerPool[j % fillerPool.length]);
    }

    // Shuffle the object list so targets aren't always first
    objectList = shuffleArray(objectList);

    // Spawn physics bodies with randomized positions
    var spawnMargin = 60;
    var spawnTop = 140; // below HUD
    for (var k = 0; k < objectList.length; k++) {
        var asset = objectList[k];
        var x = spawnMargin + Math.random() * (game.width - spawnMargin * 2);
        var y = spawnTop + Math.random() * (game.height - spawnTop - spawnMargin);
        var radius = 22 + Math.random() * 8; // Slight size variation

        var body = Bodies.circle(x, y, radius, {
            label: asset.name,
            restitution: 0.5,
            friction: 0.3,
            frictionAir: 0.02,
            render: {
                sprite: {
                    texture: asset.file,
                    xScale: (radius * 2) / 64,
                    yScale: (radius * 2) / 64
                }
            }
        });
        // Store the asset color for fallback rendering
        body._assetColor = asset.color;
        body._assetFile = asset.file;

        game.physicsBodies.push(body);
        Composite.add(game.engine.world, body);
    }

    // Update HUD
    updateHud();
    buildTargetList(targetAssets);

    // Hide modals, show HUD
    dom.victoryModal.classList.add('hidden');
    dom.gameoverModal.classList.add('hidden');
    dom.gameHud.classList.remove('hidden');
}

function clearObjects() {
    if (game.physicsBodies.length > 0) {
        Composite.remove(game.engine.world, game.physicsBodies);
    }
    game.physicsBodies = [];
}

/* =========================================================
   HUD UPDATES
   ========================================================= */
function updateHud() {
    var remaining = game.targetNames.length - game.foundNames.length;
    dom.levelNum.textContent = game.currentLevel + 1;
    dom.itemsLeft.textContent = remaining;
}

function buildTargetList(targetAssets) {
    dom.targetList.innerHTML = '';
    for (var i = 0; i < targetAssets.length; i++) {
        var asset = targetAssets[i];

        var el = document.createElement('div');
        el.className = 'target-item';
        el.setAttribute('data-name', asset.name);

        var img = document.createElement('img');
        img.src = asset.file;
        img.alt = asset.name;
        el.appendChild(img);

        dom.targetList.appendChild(el);
    }
}

/* =========================================================
   COLLECTING AN ITEM
   ========================================================= */
function onBodyTapped(body) {
    if (!game.isRunning) return;
    if (!body.label) return;

    // Check if this body is one of the targets
    var idx = game.targetNames.indexOf(body.label);
    if (idx === -1) return; // Not a target

    // Check if already found
    if (game.foundNames.indexOf(body.label) !== -1) return;

    // Mark as found
    game.foundNames.push(body.label);

    // Visual burst effect
    showCollectEffect(body.position.x, body.position.y);

    // Remove body from physics world
    Composite.remove(game.engine.world, body);
    var bodyIdx = game.physicsBodies.indexOf(body);
    if (bodyIdx !== -1) game.physicsBodies.splice(bodyIdx, 1);

    // Update target list UI
    var targetEls = dom.targetList.querySelectorAll('.target-item[data-name="' + body.label + '"]');
    for (var i = 0; i < targetEls.length; i++) {
        if (!targetEls[i].classList.contains('found')) {
            targetEls[i].classList.add('found');
            break; // Only mark the first unfound one
        }
    }

    // Update HUD counter
    updateHud();

    // Check win condition
    if (game.foundNames.length >= game.targetNames.length) {
        game.isRunning = false;
        setTimeout(showVictory, 600);
    }
}

function showCollectEffect(x, y) {
    var burst = document.createElement('div');
    burst.className = 'collect-burst';
    burst.style.left = (x - 30) + 'px';
    burst.style.top = (y - 30) + 'px';
    dom.container.appendChild(burst);
    setTimeout(function () { burst.remove(); }, 500);
}

/* =========================================================
   VICTORY / NEXT LEVEL / GAME OVER
   ========================================================= */
function showVictory() {
    if (game.currentLevel >= LEVELS.length - 1) {
        // Last level completed
        dom.gameoverModal.classList.remove('hidden');
    } else {
        dom.victoryTitle.textContent = '🎉 Level ' + (game.currentLevel + 1) + ' Complete!';
        dom.victoryMsg.textContent = 'All items found. Ready for the next?';
        dom.victoryModal.classList.remove('hidden');
    }
}

function nextLevel() {
    dom.victoryModal.classList.add('hidden');
    loadLevel(game.currentLevel + 1);
}

function restartGame() {
    dom.gameoverModal.classList.add('hidden');
    loadLevel(0);
}

/* =========================================================
   HINT SYSTEM
   Shows a pulsing circle around a target body for ~1 second
   ========================================================= */
function showHint() {
    if (game.hintCooldown || !game.isRunning) return;

    // Find first unfound target name
    var pendingTarget = null;
    for (var i = 0; i < game.targetNames.length; i++) {
        if (game.foundNames.indexOf(game.targetNames[i]) === -1) {
            pendingTarget = game.targetNames[i];
            break;
        }
    }
    if (!pendingTarget) return;

    // Find the corresponding body
    var targetBody = null;
    for (var j = 0; j < game.physicsBodies.length; j++) {
        if (game.physicsBodies[j].label === pendingTarget) {
            targetBody = game.physicsBodies[j];
            break;
        }
    }
    if (!targetBody) return;

    // Create hint circle at body's current position
    var hintSize = 100;
    var circle = document.createElement('div');
    circle.className = 'hint-circle';
    circle.style.width = hintSize + 'px';
    circle.style.height = hintSize + 'px';
    circle.style.left = (targetBody.position.x - hintSize / 2) + 'px';
    circle.style.top = (targetBody.position.y - hintSize / 2) + 'px';
    dom.container.appendChild(circle);

    // Remove after animation
    setTimeout(function () { circle.remove(); }, 1000);

    // Cooldown (3 seconds between hints)
    game.hintCooldown = true;
    dom.hintBtn.style.opacity = '0.4';
    setTimeout(function () {
        game.hintCooldown = false;
        dom.hintBtn.style.opacity = '1';
    }, 3000);
}

/* =========================================================
   UTILITY FUNCTIONS
   ========================================================= */
function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
}

function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
    }
    return arr;
}

/* =========================================================
   WINDOW RESIZE HANDLING
   ========================================================= */
function onResize() {
    game.width = window.innerWidth;
    game.height = window.innerHeight;

    if (game.render) {
        game.render.canvas.width = game.width;
        game.render.canvas.height = game.height;
        game.render.options.width = game.width;
        game.render.options.height = game.height;
    }

    // Rebuild walls for new dimensions
    if (game.engine) {
        createWalls();
    }
}

/* =========================================================
   BOOTSTRAP – Entry point
   ========================================================= */
window.onload = function () {
    cacheDom();

    // Bind UI buttons
    dom.startBtn.addEventListener('click', function () {
        requestOrientationPermission(function () {
            dom.startScreen.classList.add('hidden');
            initEngine();
            loadLevel(0);
        });
    });

    dom.nextLevelBtn.addEventListener('click', nextLevel);
    dom.restartBtn.addEventListener('click', restartGame);
    dom.hintBtn.addEventListener('click', showHint);

    // Handle resize / orientation change
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', function () {
        setTimeout(onResize, 300); // Delay for orientation animation
    });

    // Prevent default gestures that might interfere
    document.addEventListener('touchmove', function (e) {
        e.preventDefault();
    }, { passive: false });
};
