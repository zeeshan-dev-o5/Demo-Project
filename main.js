import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * 1. THREE.JS SCENE SETUP
 * Loading a hyper-realistic GLTF Shoe model from Three.js examples
 * to replace the Box geometry mock.
 */
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// Camera setup
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 10;

// Renderer setup
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 2);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 4);
dirLight.position.set(5, 5, 5);
scene.add(dirLight);

const shoeGroup = new THREE.Group();
shoeGroup.rotation.x = 0.2;
shoeGroup.rotation.y = -0.5;
scene.add(shoeGroup);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Render Loop
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();

/**
 * 2. GLTF LOADING & GSAP LOGIC
 */
const loader = new GLTFLoader();
const shoeUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/MaterialsVariantsShoe/glTF/MaterialsVariantsShoe.gltf';

loader.load(shoeUrl, (gltf) => {
    const shoe = gltf.scene;

    // Scale up the shoe to fill the screen
    shoe.scale.set(10, 10, 10);

    // Center the shoe precisely
    const box = new THREE.Box3().setFromObject(shoe);
    const center = box.getCenter(new THREE.Vector3());
    shoe.position.x += (shoe.position.x - center.x);
    shoe.position.y += (shoe.position.y - center.y);
    shoe.position.z += (shoe.position.z - center.z);

    shoeGroup.add(shoe);

    const meshes = [];
    shoe.traverse((child) => {
        if (child.isMesh) {
            meshes.push(child);
            // Ensure material allows transparency
            if (child.material) {
                child.material.transparent = true;
            }
            // Save initial local positions relative to parent for the explosion effect
            child.userData.initialY = child.position.y;
            child.userData.initialX = child.position.x;
            child.userData.initialZ = child.position.z;
        }
    });

    // We init the ScrollTrigger animations only after the meshes array is populated
    createGSAPTimeline(meshes);

}, undefined, (error) => {
    console.error("Error loading shoe GLTF:", error);
});


function createGSAPTimeline(meshes) {
    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: ".scroll-wrapper",
            start: "top top",
            end: "bottom bottom",
            scrub: 1,
        }
    });

    // -- Section 1 to 2: The Launch -> The Anatomy (Explosion)
    // Rotate group
    tl.to(shoeGroup.rotation, {
        y: Math.PI / 2,
        ease: "power4.out"
    }, 0)
        // Explode Layers
        .to(meshes, {
            // Spread sub-meshes in all directions based on their index
            y: (index) => meshes[index].userData.initialY + (index - meshes.length / 2) * 0.5,
            x: (index) => meshes[index].userData.initialX + (Math.random() - 0.5) * 2,
            z: (index) => meshes[index].userData.initialZ + (Math.random() - 0.5) * 2,
            ease: "power4.out"
        }, 0)
        // Liquid Mask Body Color Change (Void -> Volt)
        .to("body", {
            backgroundColor: "#CEFF00",
            ease: "power4.out"
        }, 0);


    // -- Section 2 to 3: The Anatomy -> The Core (X-Ray)
    // Ghost Typography parallax text shift
    tl.to("#ghost-text", {
        yPercent: -50,
        ease: "none"
    }, 0);

    // Reassemble meshes
    tl.to(meshes, {
        y: (index) => meshes[index].userData.initialY,
        x: (index) => meshes[index].userData.initialX,
        z: (index) => meshes[index].userData.initialZ,
        ease: "power4.out"
    }, 1)
        // Turn ghost-like (Heatmap view)
        .to(meshes.map(c => c.material), {
            opacity: 0.3,
            ease: "power4.out"
        }, 1)
        // Reveal heat map UI
        .to(".heat-map-glow", {
            opacity: 1,
            ease: "power4.out"
        }, 1);


    // -- Section 3 to 4: The Core -> Kinetic Energy
    // Reveal motion blur BG
    tl.to(".kinetic-video-bg", {
        opacity: 1,
        ease: "power4.out"
    }, 2)
        // Hide heat map
        .to(".heat-map-glow", {
            opacity: 0,
            ease: "power4.out"
        }, 2)
        // Rotate to display trailing side
        .to(shoeGroup.rotation, {
            y: Math.PI + 0.5,
            ease: "power4.out"
        }, 2);


    // -- Section 4 to 5: Kinetic Energy -> Final Form (CTA)
    // Revert materials and set background to white
    tl.to(".kinetic-video-bg", {
        opacity: 0,
        ease: "power4.out"
    }, 3)
        .to(shoeGroup.rotation, {
            y: Math.PI * 2, // Final crispy profile
            ease: "power4.out"
        }, 3)
        .to(meshes.map(c => c.material), {
            opacity: 1,
            ease: "power4.out"
        }, 3)
        .to("body", {
            backgroundColor: "#FFFFFF",
            ease: "power4.out"
        }, 3)

        // -- Section 5 to 6: Final Form -> Products Section
        // Fade out canvas container completely so the standard HTML grid is cleanly visible
        .to("#canvas-container", {
            opacity: 0,
            ease: "power4.out"
        }, 4);
}
