import * as THREE from "./vendor/three.module.min.js";

window.THREE = THREE;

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
  "./js/world.js",
  "./js/missions.js",
  "./js/game.js",
];

(async function () {
  for (const file of files) await loadScript(file);
})().catch(function (err) {
  console.error(err);
});
