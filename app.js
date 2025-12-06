// Глобальные переменные
let scene, camera, renderer, pipe, inhibitor, corrosionLayer, oil, oilLeak;
let currentTemperature = 25;
let currentConcentration = 22.5;
let currentFlowRate = 2.25;
let corrosionLevel = 0;
let explosionParticles = [];
let explosionVelocities = [];
let isExploded = false;
let oilOffset = 0;
let leakParticles = [];
let leakVelocities = [];
let pipeBroken = false;
let oilFlowParticles = [];
let holeMesh = null;

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    initializeSliders();
    initialize3D();
    updateCorrosion();
    updateDescription();
});

// Инициализация вкладок
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.getAttribute('data-tab');
            
            // Определяем, в какой панели находится кнопка
            const panel = button.closest('.left-panel, .right-panel');
            const allButtons = panel.querySelectorAll('.tab-button');
            const allContents = panel.querySelectorAll('.tab-content');
            
            // Убираем активный класс
            allButtons.forEach(btn => btn.classList.remove('active'));
            allContents.forEach(content => content.classList.remove('active'));
            
            // Добавляем активный класс
            button.classList.add('active');
            const contentId = tabName + '-tab';
            const content = document.getElementById(contentId);
            if (content) {
                content.classList.add('active');
            }
            
            // Если это вкладка в левой панели, обновляем описание
            if (panel.classList.contains('left-panel')) {
                updateDescription();
            }
        });
    });
}

// Инициализация ползунков
function initializeSliders() {
    const tempSlider = document.getElementById('temperature-slider');
    const concSlider = document.getElementById('concentration-slider');
    const flowSlider = document.getElementById('flow-slider');
    
    tempSlider.addEventListener('input', (e) => {
        currentTemperature = parseInt(e.target.value);
        document.getElementById('temp-value').textContent = currentTemperature;
        updateCorrosion();
        update3DModel();
        updateDescription();
    });
    
    concSlider.addEventListener('input', (e) => {
        currentConcentration = parseFloat(e.target.value);
        document.getElementById('conc-value').textContent = currentConcentration.toFixed(1);
        updateCorrosion();
        update3DModel();
        updateDescription();
    });
    
    flowSlider.addEventListener('input', (e) => {
        currentFlowRate = parseFloat(e.target.value);
        document.getElementById('flow-value').textContent = currentFlowRate.toFixed(1);
        updateCorrosion();
        update3DModel();
        updateDescription();
    });
}

// Расчет уровня коррозии
function calculateCorrosion() {
    let corrosion = 0;
    
    // Влияние температуры (-50 до 100)
    if (currentTemperature >= -50 && currentTemperature < -25) {
        // Температура застывания ингибитора
        corrosion += 50 + Math.abs(currentTemperature + 25) * 0.4;
    } else if (currentTemperature >= -25 && currentTemperature < 0) {
        // Недопустимая температура для эксплуатации
        corrosion += 60 + Math.abs(currentTemperature) * 0.3;
    } else if (currentTemperature >= 0 && currentTemperature < 25) {
        // Скорость действия снижается
        corrosion += 40 + (25 - currentTemperature) * 0.5;
    } else if (currentTemperature >= 25 && currentTemperature < 50) {
        // Стабильная работа ингибитора
        corrosion += 10 - (currentTemperature - 25) * 0.2;
    } else if (currentTemperature >= 50 && currentTemperature < 75) {
        // Необходим усиленный контроль
        corrosion += 15 + (currentTemperature - 50) * 0.3;
    } else if (currentTemperature >= 75 && currentTemperature <= 100) {
        // Критический режим
        corrosion += 22.5 + (currentTemperature - 75) * 0.7;
    }
    
    // Влияние концентрации (0 до 45)
    if (currentConcentration >= 0 && currentConcentration < 15) {
        // Ингибитор не образует сплошной защитной пленки
        corrosion += 40 - (currentConcentration / 15) * 10;
    } else if (currentConcentration >= 15 && currentConcentration <= 30) {
        // Максимальный ингибирующий эффект
        const protection = (currentConcentration - 15) / 15; // 0 до 1
        corrosion -= protection * 30; // Уменьшаем коррозию
    } else if (currentConcentration > 30 && currentConcentration <= 45) {
        // Очень высокие концентрации могут провоцировать коррозию
        corrosion += (currentConcentration - 30) * 0.8;
    }
    
    // Влияние скорости потока (0 до 4.5 Л/ч)
    if (currentFlowRate >= 0 && currentFlowRate < 1.5) {
        // Минимальная скорость - локальная коррозия
        corrosion += 25 - (currentFlowRate / 1.5) * 10;
    } else if (currentFlowRate >= 1.5 && currentFlowRate <= 3) {
        // Оптимальная скорость потока
        const optimalFactor = Math.abs(currentFlowRate - 2.25) / 0.75; // 0 до 1
        corrosion += optimalFactor * 5; // Минимальная коррозия при оптимальной скорости
    } else if (currentFlowRate > 3 && currentFlowRate <= 4.5) {
        // Высокая скорость - рост затрат без улучшения защиты
        corrosion += (currentFlowRate - 3) * 2;
    }
    
    // Ограничиваем значение от 0 до 100
    corrosion = Math.max(0, Math.min(100, corrosion));
    
    return corrosion;
}

// Обновление индикатора коррозии
function updateCorrosion() {
    corrosionLevel = calculateCorrosion();
    const fillElement = document.getElementById('corrosion-fill');
    const valueElement = document.getElementById('corrosion-value');
    
    fillElement.style.width = corrosionLevel + '%';
    valueElement.textContent = corrosionLevel.toFixed(1) + '%';
    
    // Изменение цвета в зависимости от уровня
    if (corrosionLevel < 30) {
        valueElement.style.color = '#27ae60';
    } else if (corrosionLevel < 60) {
        valueElement.style.color = '#f39c12';
    } else {
        valueElement.style.color = '#e74c3c';
    }
}

// Обновление описания в зависимости от активной вкладки
function updateDescription() {
    const leftTabButtons = document.querySelectorAll('.left-panel .tab-button');
    const descriptionContent = document.getElementById('description-tab');
    
    // Находим активную вкладку в левой панели
    let activeTab = 'temperature';
    leftTabButtons.forEach(button => {
        if (button.classList.contains('active')) {
            activeTab = button.getAttribute('data-tab');
        }
    });
    
    let descriptionHTML = '<h2>Описание</h2><div class="content-text">';
    
    if (activeTab === 'temperature') {
        descriptionHTML += '<h3>Температура</h3>';
        descriptionHTML += '<p><strong>От -50 до -25:</strong> Температура застывания ингибитора, происходит увеличение скорости распространения коррозии, т.к. в состав выбранного ингибитора входят компоненты(…) перестающие действовать при данной температуре.</p>';
        descriptionHTML += '<p><strong>От -25 до 0:</strong> Недопустимая температура для эксплуатации и хранения, что приводит к замерзанию и потере свойств ингибитора.</p>';
        descriptionHTML += '<p><strong>От 0 до +25:</strong> Скорость действия снижается. Необходим прогрев перед подачей ингибитора в трубы.</p>';
        descriptionHTML += '<p><strong>От +25 до +50:</strong> Стабильная работа ингибитора, хорошая летучесть и формирование плёнки, происходит стабилизация растворимости.</p>';
        descriptionHTML += '<p><strong>От +50 до +75:</strong> Необходим усиленный контроль концентрации из-за риска повышенного расхода и возможного медленного разложения.</p>';
        descriptionHTML += '<p><strong>От +75 до +100:</strong> Критический режим, при котором происходит резкое снижение эффективности защиты, риск усиления распространения коррозии.</p>';
    } else if (activeTab === 'concentration') {
        descriptionHTML += '<h3>Концентрация</h3>';
        descriptionHTML += '<p><strong>От 0 до 15:</strong> Ингибитор не образует сплошной защитной адсорбционной пленки на всей поверхности металла. Молекулы адсорбируются на наиболее активных участках, что приводит к локальной коррозии. Из-за этого борьба с ржавчиной неэффективна.</p>';
        descriptionHTML += '<p><strong>От 15 до 30:</strong> Максимальный ингибирующий эффект, оптимальная концентрация в замкнутом объеме обычно находится в этом диапазоне (более точный оптимальный показатель концентрации зависит от внешних факторов).</p>';
        descriptionHTML += '<p><strong>От 30 до 45:</strong> В очень высоких концентрациях ингибитор может конденсироваться на поверхности в виде капель электролита, особенно при колебаниях температуры. Это может, наоборот, спровоцировать коррозию. Также может негативно влиять на состав нефти.</p>';
    } else if (activeTab === 'flow-rate') {
        descriptionHTML += '<h3>Скорость потока (Л/ч)</h3>';
        descriptionHTML += '<p><strong>От 0 до 1.5:</strong> Из-за минимальной скорости потока ингибитора молекулы адсорбируются на ближайших участках, что способствует появлению локальной коррозии.</p>';
        descriptionHTML += '<p><strong>От 1.5 до 3:</strong> Оптимальная скорость потока обеспечивает стабильную защиту, минимальную коррозию и экономическую эффективность.</p>';
        descriptionHTML += '<p><strong>От 3 до 4.5:</strong> При высокой скорости происходит рост затрат без улучшения защиты, появляются риски эмульсии и загрязнения продукции.</p>';
    }
    
    descriptionHTML += '</div>';
    descriptionContent.innerHTML = descriptionHTML;
}

// Инициализация 3D сцены
function initialize3D() {
    const container = document.getElementById('canvas-container');
    
    // Создание сцены
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff); // Белый фон вместо серого
    
    // Камера
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 15);
    
    // Рендерер
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    
    // Освещение
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    const pointLight = new THREE.PointLight(0xffffff, 0.5);
    pointLight.position.set(-5, -5, 5);
    scene.add(pointLight);
    
    // Фон убран по запросу
    
    // Создание трубы
    createPipe();
    
    // Обработка изменения размера окна
    window.addEventListener('resize', onWindowResize);
    
    // Анимация
    animate();
}

// Создание фона с зимним лесом (заполярье России)
function createForest() {
    // Снежная земля
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    ground.receiveShadow = true;
    scene.add(ground);
    
    // Небо (холодное, сероватое)
    scene.background = new THREE.Color(0xb0c4de);
    
    // Создаем заснеженные деревья
    for (let i = 0; i < 30; i++) {
        const tree = createSnowTree();
        const angle = (Math.PI * 2 / 30) * i;
        const distance = 15 + Math.random() * 20;
        tree.position.x = Math.cos(angle) * distance;
        tree.position.z = Math.sin(angle) * distance;
        tree.position.y = -2;
        scene.add(tree);
    }
    
    // Добавляем снежные сугробы
    for (let i = 0; i < 20; i++) {
        const snowdrift = createSnowdrift();
        const angle = Math.random() * Math.PI * 2;
        const distance = 10 + Math.random() * 25;
        snowdrift.position.x = Math.cos(angle) * distance;
        snowdrift.position.z = Math.sin(angle) * distance;
        snowdrift.position.y = -1.95;
        scene.add(snowdrift);
    }
}

// Создание заснеженного дерева
function createSnowTree() {
    const treeGroup = new THREE.Group();
    
    // Ствол (темный, контрастирует со снегом)
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 3, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    treeGroup.add(trunk);
    
    // Крона (темно-зеленая, хвойная)
    const crownGeometry = new THREE.ConeGeometry(1.5, 3, 8);
    const crownMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5016 });
    const crown = new THREE.Mesh(crownGeometry, crownMaterial);
    crown.position.y = 3.5;
    crown.castShadow = true;
    treeGroup.add(crown);
    
    // Снег на ветках (белые шапки)
    const snowGeometry = new THREE.SphereGeometry(0.8, 8, 8);
    const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const snow1 = new THREE.Mesh(snowGeometry, snowMaterial);
    snow1.position.set(-0.5, 3, 0);
    treeGroup.add(snow1);
    
    const snow2 = new THREE.Mesh(snowGeometry, snowMaterial);
    snow2.position.set(0.5, 3.5, 0);
    treeGroup.add(snow2);
    
    return treeGroup;
}

// Создание снежного сугроба
function createSnowdrift() {
    const driftGeometry = new THREE.SphereGeometry(1 + Math.random() * 1.5, 8, 8);
    const driftMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xffffff,
        roughness: 0.9
    });
    const drift = new THREE.Mesh(driftGeometry, driftMaterial);
    drift.scale.y = 0.3; // Сделать более плоским
    return drift;
}

// Создание 3D модели горизонтальной длинной трубы в разрезе
function createPipe() {
    const pipeGroup = new THREE.Group();
    const pipeLength = 30; // Длина трубы
    const pipeRadius = 1.5; // Радиус трубы
    
    // Материал для стальной трубы
    const steelMaterial = new THREE.MeshStandardMaterial({
        color: 0x808080,
        metalness: 0.8,
        roughness: 0.2,
        side: THREE.DoubleSide
    });
    
    // Внешняя половина трубы (сталь, серая) - горизонтальная, длинная
    // Вид сзади - разрез сзади, видна передняя половина
    // thetaStart: Math.PI/2, thetaLength: Math.PI - разрез сзади для вида сзади
    const outerGeometry = new THREE.CylinderGeometry(pipeRadius, pipeRadius, pipeLength, 32, 1, false, Math.PI/2, Math.PI);
    const outerPipe = new THREE.Mesh(outerGeometry, steelMaterial);
    outerPipe.rotation.z = Math.PI / 2; // Поворачиваем горизонтально
    outerPipe.castShadow = true;
    outerPipe.receiveShadow = true;
    pipeGroup.add(outerPipe);
    
    // Внутренняя поверхность трубы (видна в разрезе, вид сзади)
    const innerRadius = pipeRadius * 0.83;
    const innerSurfaceGeometry = new THREE.CylinderGeometry(innerRadius, innerRadius, pipeLength, 32, 1, false, Math.PI/2, Math.PI);
    const innerSurfaceMaterial = new THREE.MeshStandardMaterial({
        color: 0x606060,
        metalness: 0.7,
        roughness: 0.3,
        side: THREE.DoubleSide
    });
    const innerSurface = new THREE.Mesh(innerSurfaceGeometry, innerSurfaceMaterial);
    innerSurface.rotation.z = Math.PI / 2;
    innerSurface.position.y = 0.02;
    pipeGroup.add(innerSurface);
    
    // Ингибитор (коричневый тонкий слой) - снаружи трубы
    const inhibitorRadius = pipeRadius * 1.05;
    const inhibitorGeometry = new THREE.CylinderGeometry(inhibitorRadius, inhibitorRadius, pipeLength, 32, 1, false, Math.PI/2, Math.PI);
    const inhibitorMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b4513,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide
    });
    inhibitor = new THREE.Mesh(inhibitorGeometry, inhibitorMaterial);
    inhibitor.rotation.z = Math.PI / 2;
    inhibitor.position.y = -0.05; // Снаружи трубы
    pipeGroup.add(inhibitor);
    
    // Слой коррозии (яркий, находится внутри разреза трубы)
    const corrosionRadius = innerRadius * 0.95; // Внутри трубы
    const corrosionGeometry = new THREE.CylinderGeometry(corrosionRadius, corrosionRadius, pipeLength, 32, 1, false, Math.PI/2, Math.PI);
    const corrosionMaterial = new THREE.MeshStandardMaterial({
        color: 0xff4500, // Яркий оранжево-красный цвет
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.3,
        emissive: 0xcc3300, // Свечение для яркости
        emissiveIntensity: 0.3
    });
    corrosionLayer = new THREE.Mesh(corrosionGeometry, corrosionMaterial);
    corrosionLayer.rotation.z = Math.PI / 2;
    corrosionLayer.position.y = 0.05; // Внутри трубы, на уровне нефти
    pipeGroup.add(corrosionLayer);
    
    // Плоскость разреза убрана по запросу
    
    // Торцы трубы (половины, вид сзади)
    const capGeometry = new THREE.CylinderGeometry(pipeRadius, pipeRadius, 0.2, 32, 1, false, Math.PI/2, Math.PI);
    const capMaterial = new THREE.MeshStandardMaterial({
        color: 0x808080,
        metalness: 0.8,
        roughness: 0.2
    });
    
    const leftCap = new THREE.Mesh(capGeometry, capMaterial);
    leftCap.rotation.z = Math.PI / 2;
    leftCap.position.x = -pipeLength / 2 - 0.1;
    leftCap.castShadow = true;
    pipeGroup.add(leftCap);
    
    const rightCap = new THREE.Mesh(capGeometry, capMaterial);
    rightCap.rotation.z = Math.PI / 2;
    rightCap.position.x = pipeLength / 2 + 0.1;
    rightCap.castShadow = true;
    pipeGroup.add(rightCap);
    
    // Нефть внутри трубы (течет слева направо, видна в разрезе)
    const oilRadius = innerRadius * 0.9;
    const oilGeometry = new THREE.CylinderGeometry(oilRadius, oilRadius, pipeLength, 32, 1, false, Math.PI/2, Math.PI);
    const oilMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        metalness: 0.3,
        roughness: 0.7,
        side: THREE.DoubleSide,
        emissive: 0x0a0a0a,
        emissiveIntensity: 0.1
    });
    oil = new THREE.Mesh(oilGeometry, oilMaterial);
    oil.rotation.z = Math.PI / 2;
    oil.position.y = 0.05;
    pipeGroup.add(oil);
    
    // Пузырьки убраны по запросу
    // createOilFlowEffect(pipeGroup, oilRadius, pipeLength);
    
    pipe = pipeGroup;
    pipe.position.y = 0;
    scene.add(pipe);
    
    // Главный вид трубы (разрез виден спереди)
    pipe.rotation.x = 0; // Без наклона по X
    pipe.rotation.y = 0; // Без поворота по Y
    
    // Позиционируем камеру для главного вида (смотрим прямо на разрез спереди)
    camera.position.set(0, 0, 20);
    camera.lookAt(0, 0, 0);
}

// Создание эффекта течения нефти (визуализация потока внутри трубы)
function createOilFlowEffect(pipeGroup, oilRadius, pipeLength) {
    const particleCount = 80; // Увеличиваем количество частиц для лучшей визуализации
    const flowGeometry = new THREE.BufferGeometry();
    const flowPositions = new Float32Array(particleCount * 3);
    const flowColors = new Float32Array(particleCount * 3);
    const flowSizes = new Float32Array(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        // Начальные позиции внутри трубы (равномерно распределены)
        flowPositions[i3] = -pipeLength / 2 + (i / particleCount) * pipeLength;
        flowPositions[i3 + 1] = 0.05 + (Math.random() - 0.5) * 0.08; // В центре по Y
        flowPositions[i3 + 2] = (Math.random() - 0.5) * oilRadius * 0.6; // По ширине трубы
        
        // Темный цвет нефти с легким отблеском
        const brightness = 0.05 + Math.random() * 0.05;
        flowColors[i3] = brightness;
        flowColors[i3 + 1] = brightness * 0.5;
        flowColors[i3 + 2] = 0.0;
        
        flowSizes[i] = 0.12 + Math.random() * 0.08;
    }
    
    flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
    flowGeometry.setAttribute('color', new THREE.BufferAttribute(flowColors, 3));
    flowGeometry.setAttribute('size', new THREE.BufferAttribute(flowSizes, 1));
    
    const flowMaterial = new THREE.PointsMaterial({
        size: 0.2,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        sizeAttenuation: true
    });
    
    const flowParticles = new THREE.Points(flowGeometry, flowMaterial);
    flowParticles.rotation.z = Math.PI / 2;
    pipeGroup.add(flowParticles);
    
    oilFlowParticles.push(flowParticles);
}

// Обновление 3D модели в зависимости от коррозии
function update3DModel() {
    if (!corrosionLayer || !inhibitor) return;
    
    // Изменение видимости и цвета слоя коррозии (яркая коррозия внутри трубы)
    const opacity = Math.min(1.0, corrosionLevel / 100 * 1.2); // Более яркая, до 100% непрозрачности
    corrosionLayer.material.opacity = opacity;
    
    // Яркий цвет коррозии (оранжево-красный, интенсивность зависит от уровня)
    const intensity = Math.min(1.0, corrosionLevel / 100);
    const r = Math.floor(255 * intensity); // 0-255 (яркий красный)
    const g = Math.floor(69 * intensity);  // 0-69 (оранжевый оттенок)
    const b = Math.floor(0); // 0 (без синего)
    corrosionLayer.material.color.setRGB(r/255, g/255, b/255);
    
    // Увеличиваем свечение в зависимости от уровня коррозии
    corrosionLayer.material.emissiveIntensity = intensity * 0.5;
    
    // Визуализация износа ингибитора
    if (inhibitor) {
        // Базовый фактор концентрации (0 до 45)
        let concFactor = currentConcentration / 45; // 0 до 1
        if (currentConcentration < 15) {
            concFactor = currentConcentration / 15 * 0.3; // При низкой концентрации видимость очень низкая
        }
        
        // Фактор температуры
        let tempFactor = 1.0;
        if (currentTemperature < 0) {
            // Очень низкие температуры - застывание
            tempFactor = 0.2 + (currentTemperature + 100) / 100 * 0.3; // От 0.2 до 0.5
        } else if (currentTemperature >= 0 && currentTemperature < 10) {
            // Низкие положительные температуры - застывание
            tempFactor = 0.3 + (currentTemperature / 10) * 0.2; // От 0.3 до 0.5
        } else if (currentTemperature >= 10 && currentTemperature < 50) {
            // Оптимальный диапазон
            tempFactor = 0.5 + ((currentTemperature - 10) / 40) * 0.4; // От 0.5 до 0.9
        } else if (currentTemperature >= 50 && currentTemperature <= 100) {
            // Высокие температуры - деструкция
            tempFactor = 0.9 - ((currentTemperature - 50) / 50) * 0.5; // От 0.9 до 0.4
        }
        
        // Фактор скорости потока
        let flowFactor = 1.0;
        if (currentFlowRate < 1.5) {
            flowFactor = 0.7 + (currentFlowRate / 1.5) * 0.2; // От 0.7 до 0.9
        } else if (currentFlowRate >= 1.5 && currentFlowRate <= 3) {
            flowFactor = 0.9 + ((currentFlowRate - 1.5) / 1.5) * 0.1; // От 0.9 до 1.0
        } else if (currentFlowRate > 3) {
            flowFactor = 1.0 - ((currentFlowRate - 3) / 1.5) * 0.2; // От 1.0 до 0.8
        }
        
        // Итоговая видимость ингибитора (износ)
        const finalOpacity = Math.max(0.1, Math.min(0.9, concFactor * tempFactor * flowFactor));
        inhibitor.material.opacity = finalOpacity;
        
        // Изменение толщины ингибитора (визуально через масштаб по Z)
        const thicknessFactor = finalOpacity;
        inhibitor.scale.set(1, 1, 0.5 + thicknessFactor * 0.5); // От 0.5 до 1.0
        
        // Изменение цвета ингибитора в зависимости от температуры
        if (currentTemperature < 0) {
            // Очень низкие температуры - темный, застывший
            inhibitor.material.color.setHex(0x654321);
        } else if (currentTemperature >= 0 && currentTemperature < 50) {
            // Нормальный коричневый цвет
            inhibitor.material.color.setHex(0x8b4513);
        } else {
            // При высокой температуре ингибитор становится менее эффективным (светлее)
            const tempFactor2 = (currentTemperature - 50) / 50; // 0 до 1
            const r = Math.floor(139 + tempFactor2 * 50); // 139-189
            const g = Math.floor(69 + tempFactor2 * 30);  // 69-99
            const b = Math.floor(19 + tempFactor2 * 20);  // 19-39
            inhibitor.material.color.setRGB(r/255, g/255, b/255);
        }
        
        // Визуализация повреждений при высокой коррозии
        if (corrosionLevel > 50) {
            const damageFactor = (corrosionLevel - 50) / 50; // 0 до 1
            // Добавляем шероховатость
            inhibitor.material.roughness = 0.5 + damageFactor * 0.5;
        } else {
            inhibitor.material.roughness = 0.3;
        }
    }
    
    // Визуальные эффекты при высокой коррозии
    if (corrosionLevel >= 75 && !pipeBroken) {
        // Разрыв трубы при достижении 75%
        breakPipe();
        pipeBroken = true;
        isExploded = true;
    } else if (corrosionLevel < 75 && pipeBroken) {
        // Сброс разрыва если коррозия снизилась
        pipeBroken = false;
        isExploded = false;
        clearLeak();
    } else if (corrosionLevel > 70 && corrosionLevel < 75 && pipe) {
        // Небольшое дрожание при критической коррозии
        pipe.position.y = Math.sin(Date.now() * 0.005) * 0.05;
    } else if (pipe && !pipeBroken) {
        pipe.position.y = 0;
    }
    
    // Анимация течения нефти слева направо (визуализация потока)
    if (oil && !pipeBroken) {
        oilOffset += 0.12;
        if (oilOffset > 30) oilOffset = 0;
        
        const time = Date.now() * 0.001;
        // Эффект движения нефти через изменение свечения
        oil.material.emissive = new THREE.Color(0x1a1a1a);
        oil.material.emissiveIntensity = 0.05 + Math.sin(time * 2) * 0.03;
        
        // Легкое волновое движение для эффекта течения
        const waveOffset = Math.sin(time * 1.5) * 0.02;
        oil.position.y = 0.05 + waveOffset;
    }
    
    // Пузырьки убраны по запросу - анимация частиц отключена
}

// Создание дыры в трубе и вытекание нефти
function breakPipe() {
    if (!pipe || holeMesh) return;
    
    const breakPosition = 0; // Позиция дыры (центр трубы)
    const holeRadius = 0.3;
    
    // Создаем дыру в трубе (цилиндрическое отверстие)
    const holeGeometry = new THREE.CylinderGeometry(holeRadius, holeRadius, 0.5, 16);
    const holeMaterial = new THREE.MeshStandardMaterial({
        color: 0x000000,
        side: THREE.DoubleSide
    });
    holeMesh = new THREE.Mesh(holeGeometry, holeMaterial);
    holeMesh.rotation.z = Math.PI / 2;
    holeMesh.position.set(breakPosition, 0, 0);
    pipe.add(holeMesh);
    
    // Создаем непрерывную утечку нефти из дыры
    startContinuousLeak(breakPosition);
    
    // Создаем лужу нефти на снегу
    createOilPuddle(breakPosition);
}

// Непрерывная утечка нефти из дыры
function startContinuousLeak(breakPosition) {
    // Создаем систему частиц для непрерывной утечки
    const leakCount = 150;
    const leakGeometry = new THREE.BufferGeometry();
    const leakPositions = new Float32Array(leakCount * 3);
    const leakVelocitiesArray = [];
    const leakColors = new Float32Array(leakCount * 3);
    const leakSizes = new Float32Array(leakCount);
    const leakLifetimes = new Float32Array(leakCount);
    
    for (let i = 0; i < leakCount; i++) {
        const i3 = i * 3;
        
        // Начальная позиция (дыра в трубе)
        leakPositions[i3] = breakPosition + (Math.random() - 0.5) * 0.2;
        leakPositions[i3 + 1] = 0.05;
        leakPositions[i3 + 2] = (Math.random() - 0.5) * 0.2;
        
        // Скорость вытекания нефти
        leakVelocitiesArray.push({
            x: (Math.random() - 0.5) * 0.08,
            y: -0.25 - Math.random() * 0.15,
            z: (Math.random() - 0.5) * 0.08
        });
        
        // Цвет нефти (темно-коричневый/черный)
        leakColors[i3] = 0.1;
        leakColors[i3 + 1] = 0.05;
        leakColors[i3 + 2] = 0.0;
        
        leakSizes[i] = 0.12 + Math.random() * 0.1;
        leakLifetimes[i] = 0; // Время жизни частицы
    }
    
    leakGeometry.setAttribute('position', new THREE.BufferAttribute(leakPositions, 3));
    leakGeometry.setAttribute('color', new THREE.BufferAttribute(leakColors, 3));
    leakGeometry.setAttribute('size', new THREE.BufferAttribute(leakSizes, 1));
    
    const leakMaterial = new THREE.PointsMaterial({
        size: 0.35,
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        blending: THREE.NormalBlending
    });
    
    const leakSystem = new THREE.Points(leakGeometry, leakMaterial);
    leakSystem.rotation.z = Math.PI / 2;
    scene.add(leakSystem);
    
    leakParticles.push(leakSystem);
    leakVelocities.push(leakVelocitiesArray);
    leakSystem.userData.lifetimes = leakLifetimes;
    leakSystem.userData.breakPosition = breakPosition;
}

// Создание лужи нефти на снегу
function createOilPuddle(xPosition) {
    const puddleGeometry = new THREE.CircleGeometry(2, 32);
    const puddleMaterial = new THREE.MeshStandardMaterial({
        color: 0x0a0a0a,
        roughness: 0.9,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85
    });
    const puddle = new THREE.Mesh(puddleGeometry, puddleMaterial);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(xPosition, -1.99, 0);
    scene.add(puddle);
    
    // Сохраняем ссылку для возможного удаления
    if (!oilLeak) oilLeak = [];
    oilLeak.push(puddle);
    
    // Увеличиваем лужу со временем
    puddle.userData.growthRate = 0.01;
    puddle.userData.maxSize = 5;
}

// Очистка утечки
function clearLeak() {
    leakParticles.forEach(particle => {
        if (particle.parent) {
            scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();
        }
    });
    leakParticles = [];
    leakVelocities = [];
    
    if (oilLeak) {
        oilLeak.forEach(puddle => {
            if (puddle.parent) {
                scene.remove(puddle);
                puddle.geometry.dispose();
                puddle.material.dispose();
            }
        });
        oilLeak = [];
    }
    
    // Удаляем дыру
    if (holeMesh && holeMesh.parent) {
        holeMesh.parent.remove(holeMesh);
        holeMesh.geometry.dispose();
        holeMesh.material.dispose();
        holeMesh = null;
    }
}


// Обработка изменения размера окна
function onWindowResize() {
    const container = document.getElementById('canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

// Анимационный цикл
function animate() {
    requestAnimationFrame(animate);
    
    // Труба НЕ крутится вокруг своей оси - убрали pipe.rotation.y += 0.005
    
    // Обновление модели
    update3DModel();
    
    // Обновление частиц непрерывной утечки нефти
    if (pipeBroken && leakParticles.length > 0) {
        leakParticles.forEach((particle, index) => {
            if (particle.parent && leakVelocities[index]) {
                const positions = particle.geometry.attributes.position.array;
                const velocities = leakVelocities[index];
                const lifetimes = particle.userData.lifetimes;
                const breakPos = particle.userData.breakPosition || 0;
                
                for (let i = 0; i < velocities.length; i++) {
                    const i3 = i * 3;
                    lifetimes[i] += 0.016; // Увеличиваем время жизни
                    
                    // Если частица упала на землю или слишком старая, возвращаем её в дыру
                    if (positions[i3 + 1] < -1.9 || lifetimes[i] > 5) {
                        positions[i3] = breakPos + (Math.random() - 0.5) * 0.2;
                        positions[i3 + 1] = 0.05;
                        positions[i3 + 2] = (Math.random() - 0.5) * 0.2;
                        velocities[i].x = (Math.random() - 0.5) * 0.08;
                        velocities[i].y = -0.25 - Math.random() * 0.15;
                        velocities[i].z = (Math.random() - 0.5) * 0.08;
                        lifetimes[i] = 0;
                    } else {
                        // Обновляем позиции
                        positions[i3] += velocities[i].x * 0.1;
                        positions[i3 + 1] += velocities[i].y * 0.1;
                        positions[i3 + 2] += velocities[i].z * 0.1;
                        
                        // Гравитация для нефти
                        velocities[i].y -= 0.02;
                        
                        // Затухание горизонтального движения
                        velocities[i].x *= 0.95;
                        velocities[i].z *= 0.95;
                        
                        // Останавливаем частицы когда они достигают земли
                        if (positions[i3 + 1] < -1.9) {
                            positions[i3 + 1] = -1.9;
                            velocities[i].y = 0;
                            velocities[i].x *= 0.9;
                            velocities[i].z *= 0.9;
                        }
                    }
                }
                
                particle.geometry.attributes.position.needsUpdate = true;
            }
        });
        
        // Увеличиваем лужу нефти на снегу
        if (oilLeak && oilLeak.length > 0) {
            oilLeak.forEach(puddle => {
                if (puddle.userData.growthRate && puddle.scale.x < puddle.userData.maxSize) {
                    puddle.scale.x += puddle.userData.growthRate;
                    puddle.scale.z += puddle.userData.growthRate;
                }
            });
        }
    }
    
    renderer.render(scene, camera);
}

// Интерактивное управление камерой (опционально)
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

document.getElementById('canvas-container').addEventListener('mousedown', (e) => {
    isDragging = true;
    previousMousePosition = { x: e.clientX, y: e.clientY };
});

document.getElementById('canvas-container').addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - previousMousePosition.x;
    const deltaY = e.clientY - previousMousePosition.y;
    
    // Вращаем камеру вокруг горизонтальной трубы
    const angleX = deltaX * 0.01;
    const angleY = deltaY * 0.01;
    
    // Вращение камеры вокруг центра сцены
    const radius = camera.position.length();
    const theta = Math.atan2(camera.position.x, camera.position.z);
    const phi = Math.acos(camera.position.y / radius);
    
    const newTheta = theta - angleX;
    const newPhi = Math.max(0.1, Math.min(Math.PI - 0.1, phi + angleY));
    
    camera.position.x = radius * Math.sin(newPhi) * Math.sin(newTheta);
    camera.position.y = radius * Math.cos(newPhi);
    camera.position.z = radius * Math.sin(newPhi) * Math.cos(newTheta);
    
    camera.lookAt(0, 0, 0);
    
    previousMousePosition = { x: e.clientX, y: e.clientY };
});

document.getElementById('canvas-container').addEventListener('mouseup', () => {
    isDragging = false;
});

document.getElementById('canvas-container').addEventListener('mouseleave', () => {
    isDragging = false;
});

// Зум колесиком мыши
document.getElementById('canvas-container').addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY * 0.01;
    const currentDistance = camera.position.length();
    const newDistance = Math.max(10, Math.min(50, currentDistance * (1 + delta)));
    camera.position.normalize().multiplyScalar(newDistance);
    camera.lookAt(0, 0, 0);
});

