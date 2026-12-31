import * as THREE from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "./vendor/utils/SkeletonUtils.js";

window.THREE = THREE;
window.GLTFLoader = GLTFLoader;
window.cloneSkinned = cloneSkinned;

function loadScript(src) {
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = function () { reject(new Error("Failed to load " + src)); };
    document.body.appendChild(script);
  });
}

const files = [
  "./js/config.js",
  "./js/vendor/solana-web3.iife.min.js",
  "./js/audio.js",
  "./js/wallet.js",
  "./js/house.js",
  "./js/play.js",
  "./js/game.js",
];

(async function () {
  for (const file of files) await loadScript(file);
})().catch(function (err) {
  console.error(err);
});
