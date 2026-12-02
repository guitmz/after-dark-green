const heading = document.querySelector('h1');

if (heading && !heading.childElementCount && typeof baffle === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  baffle(heading).start().reveal(1500);
}
