let hasStarted = false;
let isOwner = false;
let playerCount = 0;

const canvasBack = document.getElementById("canvasBack");
const bctx = canvasBack.getContext("2d");

const canvasFront = document.getElementById("canvasFront");
const fctx = canvasFront.getContext("2d")

let mouseOverCanvas = false;

const others = {};
const socket = new WebSocket(location.origin.replace("http", "ws"));
const username = sessionStorage.getItem("username");
const me = sessionStorage.getItem("id");

const a = 2 * Math.PI / 6;
const r = 30;
let hexPosArray = []

const waitingRoomCenterer = document.getElementById("waitingRoomCenterer");
const startButton = document.getElementById("startButton");
const leaveButton = document.getElementById("leaveButton");

const roomCode = document.getElementById("roomCodeHolder");
const bigRoomCode = document.getElementById("bigRoomCodeHolder");
let roomId = sessionStorage.getItem("roomId");
roomId = roomId.toUpperCase()
roomCode.textContent = roomId;
bigRoomCode.textContent = roomId;

let currentHoveredHex = null;
let otherHoveredHexes = { }
let selectedHex = null;
let moveableHexes = [ ]

let currentPlayerPosition = null;
let otherPlayerPositions = []

let deletedHexes = [ ]

const playerColorPalettes = [
    { base: "#D32F2F", light: "#FF8A80", hover: "#FFCDD2" },
    { base: "#1976D2", light: "#64B5F6", hover: "#BBDEFB" },
    { base: "#388E3C", light: "#81C784", hover: "#C8E6C9" },
    { base: "#F57C00", light: "#FFB74D", hover: "#FFE0B2" },
    { base: "#7B1FA2", light: "#BA68C8", hover: "#E1BEE7" },
    { base: "#0097A7", light: "#4DD0E1", hover: "#B2EBF2" },
    { base: "#C2185B", light: "#F06292", hover: "#F8BBD0" },
    { base: "#5D4037", light: "#A1887F", hover: "#D7CCC8" },
    { base: "#FBC02D", light: "#FFEE58", hover: "#FFF59D" },
    { base: "#455A64", light: "#90A4AE", hover: "#CFD8DC" },
    { base: "#0D47A1", light: "#42A5F5", hover: "#90CAF9" },
    { base: "#689F38", light: "#AED581", hover: "#DCEDC8" },
    { base: "#AD1457", light: "#EC407A", hover: "#FCE4EC" },
    { base: "#3F51B5", light: "#7986CB", hover: "#C5CAE9" },
    { base: "#00796B", light: "#4DB6AC", hover: "#B2DFDB" },
    { base: "#E64A19", light: "#FF8A65", hover: "#FFCCBC" }
];

let selectedPallete = playerColorPalettes[Math.floor(Math.random() * playerColorPalettes.length)];
const dotColour = selectedPallete.base

startButton.classList.add("notClickableButton")

canvasFront.addEventListener("pointermove", (e) => {
    const closestHex = checkMousePosition(e)
    currentHoveredHex = closestHex ? { xValue: closestHex.xValue, yValue: closestHex.yValue, color: selectedPallete.hover } : null;
    const positionData = {
        type: "UPDATE_MOUSE_POSITION",
        payload: { id: me, x: e.offsetX, y: e.offsetY, colour: dotColour, name: username, hoveredHex: currentHoveredHex, clientRoomId: roomId },
    }
    if (socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify(positionData));
});

startButton.addEventListener("click", (e) => {
    const requestStart = {
        type: "REQUEST_GAME_START",
        payload: { id: me, roomId: roomId },
    }

    socket.send(JSON.stringify(requestStart));
})

function animateAfterStarting() {
    const waitingRoomHolder = document.getElementById("waitingRoomHolder");
    waitingRoomHolder.classList.toggle("moved");

    const buttonsHolder = document.getElementById("buttonsHolder");
    buttonsHolder.classList.toggle("moved");
}

socket.onopen = () => {
    const requestSocketReconnection = {
        type: "REQUEST_SOCKET_RECONNECTION",
        payload: { reconnectRequestId: me, reconnectRequestRoomId: roomId },
    }

    const sendHexaGridInformation = {
        type: "HEXAGRID_INFO",
        payload: { hexaGrid: hexPosArray },
    }

    const requestOwnerInformation = {
        type: "OWNER_INFO",
        payload: { id: me, roomId: roomId },
    }

    const sendColour = {
        type: "COLOUR",
        payload: { colour: selectedPallete, id: me, roomId: roomId },
    }

    socket.send(JSON.stringify(sendHexaGridInformation));
    socket.send(JSON.stringify(requestOwnerInformation));
    socket.send(JSON.stringify(requestSocketReconnection));
    socket.send(JSON.stringify(sendColour));
}

socket.addEventListener("message", (e) => {
    try {
        const data = JSON.parse(e.data);

        switch (data.type) {
            case "REQUEST_CLIENT_ID": {
                const identifier = {
                    type: "RETURN_CLIENT_ID",
                    payload: {id: me}
                }
                if (socket.readyState !== WebSocket.OPEN) return;
                socket.send(JSON.stringify(identifier));
                break;
            }
            case "UPDATE_MOUSE_POSITION": {
                const {id, x, y, colour, name, hoveredHex} = data.payload;
                others[id] = {x, y, colour, name};
                otherHoveredHexes[id] = hoveredHex;
                break;
            }
            case "DELETE_DISCONNECTED_ID": {
                playerCount -= 1

                if (playerCount <= 1) {
                    startButton.classList.add("notClickableButton")
                }

                const {deleteID} = data.payload;
                delete others[deleteID];
                break;
            }
            case "CONFIRM_OWNERSHIP": {
                if (playerCount >= 2) {
                    startButton.classList.remove("notClickableButton");
                }
                isOwner = true
                break;
            }
            case "CONFIRM_START": {
                const { startPos } = data.payload;
                currentPlayerPosition = startPos;
                animateAfterStarting();

                const sendPlayerPosition = {
                    type: "SEND_PLAYER_POSITION",
                    payload: { id: me, roomId: roomId, currentPos: null, targetPos: currentPlayerPosition, playerColor: selectedPallete },
                }

                socket.send(JSON.stringify(sendPlayerPosition));

                break;
            }

            case "SEND_PLAYER_POSITION": {
                const { targetPos, playerColor, id } = data.payload;
                if (id === me) {
                    currentPlayerPosition = targetPos;
                } else {
                    const targetIndex = otherPlayerPositions.findIndex(player => player.id === id);

                    if (targetIndex === -1) {
                        otherPlayerPositions.push({ pos: targetPos, playerColor: playerColor, id: id });
                    } else {
                        otherPlayerPositions[targetIndex] = { pos: targetPos, playerColor: playerColor, id: id }
                    }
                }

                break;
            }

            case "NEW_PLAYER_INFO": {
                playerCount += 1
                startButton.classList.remove("notClickableButton");

                break;
            }

            case "REQUEST_COLOUR_CHANGE": {
                const { takenColour } = data.payload;
                const paletteCopy = structuredClone(playerColorPalettes)
                const index = paletteCopy.findIndex(takenColour)
                paletteCopy.splice(index, 1)

                selectedPallete = paletteCopy[Math.floor(Math.random() * paletteCopy.length)];
                break;
            }

            case "DELETE_HEX": {
                const { hex } = data.payload;

                deletedHexes.push(hex);
            }


        }
    } catch (error) {
        console.log("Failed to parse incoming message:", error);
    }
});

document.addEventListener("click", (e) => {
    if (typeof currentHoveredHex === "undefined") { return; }
    if (currentHoveredHex === null) { return; }

    selectedHex = currentHoveredHex;
    const clickOnPlayer = Math.round(selectedHex.xValue) === Math.round(currentPlayerPosition.xValue) && Math.round(selectedHex.yValue) === Math.round(currentPlayerPosition.yValue)
    if (clickOnPlayer) {
        moveableHexes = acquireSurroundingHexes(selectedHex);
    } else {
        const movedHex = checkSurroundingHexes(moveableHexes)
        if (typeof movedHex !== "undefined" && movedHex !== null) {
            const requestMove = {
                type: "SEND_PLAYER_POSITION",
                payload: { id: me, roomId: roomId, currentPos: currentPlayerPosition, targetPos: movedHex, playerColor: selectedPallete },
            }

            socket.send(JSON.stringify(requestMove));
        } else {
            const requestDeletion = {
                type: "DELETE_TILE",
                payload: { id: me, roomId: roomId, targetHex: selectedHex },
            }

            socket.send(JSON.stringify(requestDeletion));
        }

        moveableHexes = []
    }
})

function checkSurroundingHexes(hexesArray) {
    for (const hex of hexesArray) {
        if (typeof hex === "undefined") { continue; }
        if (hex === null) { continue; }
        if (Math.round(selectedHex.xValue) === Math.round(hex.xValue) && Math.round(selectedHex.yValue) === Math.round(hex.yValue)) {
            return(hex)
        }
    }
}

function acquireSurroundingHexes(selectedHex) {
    const hexArray = []
    const yPos = selectedHex ? Math.round(selectedHex.yValue) : null; // 5 cuz the y (and x but x doesnt matter) values are offsetted
    let isEven = false
    for (const array of hexPosArray) {
        const hexodd = array[1]
        const hexeven = array[0]

        const checkOddYValue = hexodd ? Math.round(hexodd.yValue) === yPos : false;
        const checkEvenYValue = hexeven ? Math.round(hexeven.yValue) === yPos : false;

        if (checkOddYValue || checkEvenYValue) {
            isEven = checkEvenYValue;
            const id = array.findIndex(hex => hex !== null && hex.xValue === selectedHex.xValue);
            const arrayId = hexPosArray.indexOf(array)

            const arrayAbove = hexPosArray[arrayId - 1]
            const arrayBelow = hexPosArray[arrayId + 1]

            hexArray.push(array[id-1]);
            hexArray.push(array[id+1]);
            hexArray.push(arrayAbove ? arrayAbove[id] : null);
            hexArray.push(arrayBelow ? arrayBelow[id] : null);

            if (isEven) {
                hexArray.push(arrayAbove ? arrayAbove[id - 1] : null);
                hexArray.push(arrayAbove ? arrayAbove[id + 1] : null);
            } else {
                hexArray.push(arrayBelow ? arrayBelow[id - 1] : null);
                hexArray.push(arrayBelow ? arrayBelow[id + 1] : null);
            }

            break;
        }
    }

    return hexArray;
}

let isBackgroundDrawn;
function drawBg() {
    if (isBackgroundDrawn) { return;}

    drawGrid(canvasBack.width, canvasBack.height);

    isBackgroundDrawn = true;
}
drawBg();

function draw() {
    fctx.clearRect(0, 0, canvasFront.width, canvasFront.height);
    for (const hexobj of Object.values(otherHoveredHexes)) {
        drawHexagon( fctx, hexobj.x, hexobj.y, hexobj.color, true );
    }
    for (const hex of moveableHexes) {
        if (hex) { drawHexagon(fctx, hex.xValue, hex.yValue, selectedPallete.light, true); }
    }
    if (currentHoveredHex) { drawHexagon(fctx, currentHoveredHex.xValue, currentHoveredHex.yValue, selectedPallete.hover, true); }
    if (currentPlayerPosition) { drawPlayer(fctx, currentPlayerPosition.xValue, currentPlayerPosition.yValue, selectedPallete.base); }
    drawOtherPlayerPositions()
    for (const hex of deletedHexes ) {
        drawHexagon(bctx, hex.xValue, hex.yValue, "#c7c7c7", true);
    }
    drawOtherMice()
    requestAnimationFrame(draw);
}

function drawOtherMice() {
    for (const { x, y, colour, name } of Object.values(others)) {
        fctx.beginPath();
        fctx.arc(x, y, 5, 0, Math.PI * 2);
        fctx.fillStyle = colour;
        fctx.fill();

        fctx.font = "10px JetBrains Mono";
        fctx.fillText(name, x - (name.length / 3) * 10, y + 20)
    }
}

function drawOtherPlayerPositions() {
    if (otherPlayerPositions.length === 0) { return; }

    for (const { pos, playerColor } of otherPlayerPositions) {
        drawPlayer(fctx, pos.xValue, pos.yValue, playerColor.base);
    }
}

function drawGrid(width, height) {
    for (let y = r; y + (r * 3) < height; y += r * Math.sin(a)) {
        const currentRow = []
        if (y + r * 4 > height) {
            for (let x = r, j = 0; x + r < width; x += r * (1 + Math.cos(a)), 1 ** j++ * r * Math.sin(a)) {
                if (j % 2 === 0) {
                    const posObj = {xValue: x + 10, yValue: y + 5}
                    currentRow.push(posObj)
                    drawHexagon(bctx, x + 10, y + 5, selectedPallete.hover, false);
                } else {
                    currentRow.push(null)
                }
            }

            hexPosArray.push(currentRow);
            continue
        }

        for (let x = r, j = 0; x + r < width; x += r * (1 + Math.cos(a)), y += (-1) ** j++ * r * Math.sin(a)) {

            const posObj = {xValue: x + 10, yValue: y + 5}
            currentRow.push(posObj)
            drawHexagon(bctx, x + 10, y + 5, selectedPallete.hover, false);
        }

        hexPosArray.push(currentRow);
    }
}

function drawHexagon(ctx, x, y, color, fill) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
        ctx.lineTo(x + r * Math.cos(a * i), y + r * Math.sin(a * i));
    }
    ctx.closePath();
    if (fill) {
        ctx.fillStyle = color;
        ctx.fill()
    }
    ctx.lineWidth = 3;
    ctx.stroke();
}

function drawPlayer(ctx, x, y, color) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
}

function checkMousePosition(event) {
    const rect = canvasFront.getBoundingClientRect();

    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    let closestHexPos;

    for (const hexArray of hexPosArray) {
        for (const hex of hexArray) {
            if (!hex) { continue; }
            const x = hex.xValue
            const y = hex.yValue
            const distance = calculatePointDistance(x, y, mouseX, mouseY);

            if (typeof closestHexPos !== "undefined" && closestHexPos !== null ) {
                if (distance < closestHexPos.distance) {
                    closestHexPos = { xValue: x, yValue: y, distance: distance };
                }
            } else {
                closestHexPos = { xValue: x, yValue: y, distance: distance };
            }
        }
    }

    return closestHexPos;
}

function calculatePointDistance(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1)**2 + (y2 - y1)**2);
}

canvasFront.addEventListener("mouseover", (e) => {
    mouseOverCanvas = true;
})

canvasFront.addEventListener("mouseout", (e) => {
    mouseOverCanvas = false;
})

startButton.addEventListener("mouseover", (e) => {
    if (!isOwner) { return; }
    startButton.classList.add("buttonHover");
})

startButton.addEventListener("mouseout", (e) => {
    if (!isOwner) { return; }
    startButton.classList.remove("buttonHover");
})

leaveButton.addEventListener("mouseover", (e) => {
    leaveButton.classList.add("buttonHover");
})

leaveButton.addEventListener("mouseout", (e) => {
    leaveButton.classList.remove("buttonHover");
})


draw();