const track = document.querySelector(".carousel-track");
const slides = document.querySelectorAll(".carousel-slide");
const viewport = document.querySelector(".carousel-viewport");

const prevButton = document.querySelector("#prev-btn");
const nextButton = document.querySelector("#next-btn");
const counter = document.querySelector("#carousel-counter");

let currentIndex = 0;

function updateCarousel() {
  const slideWidth = slides[0].getBoundingClientRect().width;
  const trackStyle = getComputedStyle(track);
  const gap = parseFloat(trackStyle.gap);

  const maxIndex = slides.length - 2;
  currentIndex = Math.max(0, Math.min(currentIndex, maxIndex));

  const maxTranslate = track.scrollWidth - viewport.clientWidth;
  const position = Math.min(currentIndex * (slideWidth + gap), maxTranslate);

  track.style.transform = `translateX(-${position}px)`;

  counter.textContent = `${currentIndex + 1} / ${slides.length}`;

  prevButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === maxIndex;
}

nextButton.addEventListener("click", () => {
  currentIndex++;
  updateCarousel();
});

prevButton.addEventListener("click", () => {
  currentIndex--;
  updateCarousel();
});

window.addEventListener("resize", updateCarousel);

updateCarousel();
