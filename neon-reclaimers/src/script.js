// Elements
const arenaDiv = document.getElementById("arena");
const player = document.createElement("div"); player.id="player"; arenaDiv.appendChild(player);
const enemy = document.createElement("div"); enemy.id="enemy"; arenaDiv.appendChild(enemy);

const enemyNameLabel = document.createElement("div");
enemyNameLabel.id="enemy-name"; arenaDiv.appendChild(enemyNameLabel); enemyNameLabel.textContent="Enemy";

const playerHealthBar = document.getElementById("player-health-inner");
const enemyHealthBar = document.getElementById("enemy-health-inner");
const storylineOverlay = document.getElementById("storyline-overlay");
const gameContainer = document.getElementById("game-container");
const levelDisplay = document.getElementById("level-display");
const cooldownText = document.getElementById("cooldown-timer");
const gameOverOverlay = document.getElementById("game-over-overlay");

const chooseSpecialBtn = document.getElementById("choose-special");
const chooseHealBtn = document.getElementById("choose-heal");
const resetBtn = document.getElementById("reset-btn");

const arenaWidth=800, arenaHeight=300;
const fighterWidth=80, fighterHeight=80;
const moveDistance=20, verticalMove=20;
const knockbackDistance=30, blockKnockback=15;

let playerPos=50, playerY=0, enemyPos=670, enemyY=0;
let playerHealth=100, enemyHealth=100, level=1;
let attackCooldown=false, blockCooldown=false, specialCooldown=false;
let playerBlocking=false, enemyBlocking=false;
let healChosen=false, healUsed=false, specialChosen=true;

// --- Functions ---
function updatePositions(){
  player.style.left=playerPos+"px"; player.style.bottom=playerY+"px";
  enemy.style.left=enemyPos+"px"; enemy.style.bottom=enemyY+"px";
  enemyNameLabel.style.left=enemyPos+"px";
}

function updateHealth(){
  playerHealthBar.style.width=playerHealth+"%";
  enemyHealthBar.style.width=enemyHealth+"%";
}

function tilt(character,direction){
  character.style.transform="rotate("+(direction==="left"?"15deg":"-15deg")+")";
  setTimeout(()=>{ character.style.transform=""; },150);
}

function startBlock(character,isPlayer){
  if(blockCooldown) return;
  if(isPlayer) playerBlocking=true; else enemyBlocking=true;
  blockCooldown=true; setTimeout(()=>blockCooldown=false,3000);
  setTimeout(()=>{ if(isPlayer) playerBlocking=false; else enemyBlocking=false; },1000);
}

function playerAttack(damage){
  const hDist = Math.abs(playerPos - enemyPos);
  const vDist = Math.abs(playerY - enemyY);

  if(hDist <= 100 && vDist <= 50){
    let actual = damage;

    if(enemyBlocking){
      actual = Math.floor(damage * 0.5);
      enemyPos += (enemyPos > playerPos ? blockKnockback : -blockKnockback);
    } else {
      enemyPos += (enemyPos > playerPos ? knockbackDistance : -knockbackDistance);
    }

    // Clamp so enemy stays inside arena
    enemyPos = Math.max(0, Math.min(arenaWidth - (level === 5 ? 120 : fighterWidth), enemyPos));

    enemyHealth = Math.max(0, enemyHealth - actual);
    updateHealth();
    tilt(enemy,"left");

    if(level===5 && enemyHealth>0 && Math.random()<0.15) setTimeout(bossSpecial,500);

    if(enemyHealth <= 0){
      if(level===5) bossDefeated();
      else nextLevel();
    } else {
      setTimeout(enemyAction, 500);
    }
  }
}

function bossSpecial(){
  if(playerHealth<=0) return;
  let dmg=10 + level; // debuffed boss attack
  if(playerBlocking) dmg=Math.floor(dmg*0.5);
  playerPos += (playerPos < enemyPos ? -blockKnockback : blockKnockback);
  playerPos = Math.max(0, Math.min(arenaWidth - fighterWidth, playerPos));
  playerHealth = Math.max(0, playerHealth-dmg);
  updateHealth(); tilt(player,"right");
  if(playerHealth<=0) showGameOver();
}

function enemyAction(){
  if(enemyHealth<=0) return;
  let hDist=playerPos-enemyPos;
  if(Math.abs(hDist)>100) enemyPos+= (hDist>0?moveDistance:-moveDistance)/2;
  let vDist=playerY-enemyY;
  if(Math.abs(vDist)>10) enemyY+= (vDist>0?verticalMove:-verticalMove)/2;
  enemyPos=Math.max(0,Math.min(arenaWidth-(level===5?120:fighterWidth),enemyPos));
  enemyY=Math.max(0,Math.min(arenaHeight-fighterHeight,enemyY));
  updatePositions();
  Math.random()<0.5 ? enemyAttack() : startBlock(enemy,false);
}

function enemyAttack(){
  const hDist = Math.abs(playerPos - enemyPos);
  const vDist = Math.abs(playerY - enemyY);

  if(hDist<=100 && vDist<=50 && enemyHealth>0){
    let dmg=5 + level; // debuffed enemy attack

    if(playerBlocking){
      dmg=Math.floor(dmg*0.5);
      playerPos += (playerPos < enemyPos ? -blockKnockback : blockKnockback);
    } else {
      playerPos += (playerPos < enemyPos ? -knockbackDistance : knockbackDistance);
    }

    // Clamp player
    playerPos = Math.max(0, Math.min(arenaWidth - fighterWidth, playerPos));

    playerHealth = Math.max(0, playerHealth-dmg);
    updateHealth();
    tilt(player,"right");
    if(playerHealth<=0) showGameOver();
  }
}

function doAttack(action){
  if(attackCooldown) return; attackCooldown=true; action();
  setTimeout(()=>attackCooldown=false,2000);
}

function startSpecialCooldown(){
  specialCooldown=true; let timeLeft=10; cooldownText.textContent=`${timeLeft}s`;
  const timer=setInterval(()=>{ timeLeft--; cooldownText.textContent=`${timeLeft}s`;
    if(timeLeft<=0){ specialCooldown=false; cooldownText.textContent="Special Ready"; clearInterval(timer);}
  },1000);
}

function nextLevel(){
  level++; levelDisplay.textContent=`Level ${level}`;
  playerHealth=100; enemyHealth=80 + level*8; playerPos=50; playerY=0; enemyPos=670; enemyY=0; // debuffed enemy health
  healUsed=false;
  if(level===5){ enemy.classList.add("boss"); enemyNameLabel.textContent="BOSS"; }
  else{ enemyNameLabel.textContent="Enemy"; enemy.classList.remove("boss"); }
  updateHealth(); updatePositions();
}

function bossDefeated(){
  enemyHealth=0; updateHealth();
  storylineOverlay.innerHTML=`🎉 You defeated the boss and saved the city!<br><button id="restart-btn2">Play Again</button>`;
  storylineOverlay.classList.remove("hidden"); gameContainer.classList.add("hidden");
  document.getElementById("restart-btn2").addEventListener("click", ()=>{
    restartGame(); storylineOverlay.classList.add("hidden"); gameContainer.classList.remove("hidden");
  });
}

function showGameOver(){
  gameOverOverlay.classList.remove("hidden");
}

function restartGame(){
  level=1; playerHealth=100; enemyHealth=100; playerPos=50; playerY=0; enemyPos=670; enemyY=0;
  enemy.classList.remove("boss"); enemyNameLabel.textContent="Enemy";
  updateHealth(); updatePositions(); levelDisplay.textContent="Level 1";
  healUsed=false; specialChosen=true; healChosen=false;
  gameOverOverlay.classList.add("hidden"); storylineOverlay.classList.remove("hidden");
}

// --- Controls ---
document.addEventListener("keydown",(e)=>{
  const key=e.key.toLowerCase();
  if(key==="a" && playerPos>0) playerPos-=moveDistance;
  else if(key==="d" && playerPos<arenaWidth-(level===5?120:fighterWidth)) playerPos+=moveDistance;
  else if(key==="w" && playerY+verticalMove<=arenaHeight-fighterHeight) playerY+=verticalMove;
  else if(key==="s" && playerY-verticalMove>=0) playerY-=verticalMove;
  updatePositions();

  if(key==="v") doAttack(()=>{ playerAttack(10); setTimeout(enemyAction,800); }); // Punch
  else if(key==="c") doAttack(()=>{ playerAttack(15); setTimeout(enemyAction,800); }); // Kick
  else if(key==="f" && !specialCooldown && specialChosen){ playerAttack(30); setTimeout(enemyAction,800); startSpecialCooldown(); }
  else if(key==="b") startBlock(player,true); // Block
  else if(key==="h" && healChosen && !healUsed){ playerHealth=Math.min(100,playerHealth+50); updateHealth(); healUsed=true; }
});

// --- Start Choice ---
chooseSpecialBtn.addEventListener("click", ()=>{
  specialChosen=true; healChosen=false; storylineOverlay.classList.add("hidden"); gameContainer.classList.remove("hidden");
  updatePositions(); updateHealth();
});
chooseHealBtn.addEventListener("click", ()=>{
  specialChosen=false; healChosen=true; healUsed=false; storylineOverlay.classList.add("hidden"); gameContainer.classList.remove("hidden");
  updatePositions(); updateHealth();
});

// Restart from overlay button
resetBtn.addEventListener("click",()=>{
  restartGame(); storylineOverlay.classList.remove("hidden"); gameContainer.classList.remove("hidden");
});

updatePositions(); updateHealth();
