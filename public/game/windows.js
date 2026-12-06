const toolWindow = document.getElementById("toolWindow");
const draggableArea = document.getElementById("draggableToolWindowArea")

const moveActionButton = document.getElementById("moveActionButton");
const hammerActionButton = document.getElementById("hammerActionButton");

let isMouseDown = false;

draggableArea.addEventListener("mousedown", (e) => {
    isMouseDown = true;
    const x = e.clientX - toolWindow.offsetLeft;
    const y = e.clientY - toolWindow.offsetTop;

    toolWindow.style.transition = "scale 0.15s ease-out";
    toolWindow.style.scale = "1.05";

    window.addEventListener('mousemove', (e) => {
        if (isMouseDown) {
            toolWindow.style.setProperty('--left', `${e.clientX - x}px`);
            toolWindow.style.setProperty('--top', `${e.clientY - y}px`);
        }
    });

    draggableArea.addEventListener('mouseup', () => {
        isMouseDown = false;
        toolWindow.style.transition = "scale 0.2s ease-out";
        toolWindow.style.scale = "1";
    });
})

moveActionButton.addEventListener("mouseover", (e) => {
    moveActionButton.classList.add("actionButtonHover");
})

moveActionButton.addEventListener("mouseout", (e) => {
    moveActionButton.classList.remove("actionButtonHover");
})

hammerActionButton.addEventListener("mouseover", (e) => {
    hammerActionButton.classList.add("actionButtonHover");
})

hammerActionButton.addEventListener("mouseout", (e) => {
    hammerActionButton.classList.remove("actionButtonHover");
})


moveActionButton.addEventListener("click", (e) => {
    sessionStorage.setItem("currentAction", "move")
})

hammerActionButton.addEventListener("click", (e) => {
    sessionStorage.setItem("currentAction", "hammer")
})