const satisfaction = document.querySelector("#satisfaction");
const experience = document.querySelector("#experience");

function animateNumber(element, start, end, duration) {
  const startTime = performance.now();

  function updateNumber(currentTime) {
    const elapsedTime = currentTime - startTime;

    const progress = Math.min(elapsedTime / duration, 1);

    const currentNumber = Math.floor(start + (end - start) * progress);

    element.textContent = currentNumber;

    if (progress < 1) {
      requestAnimationFrame(updateNumber);
    }
  }

  requestAnimationFrame(updateNumber);
}

animateNumber(satisfaction, 0, 99, 2500);
animateNumber(experience, 4, 25, 2200);
