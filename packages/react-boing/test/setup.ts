// happy-dom rejects `Animation.finished` with an AbortError when an animation
// is cancelled. Nothing in the tests awaits those promises, so mark every one
// as handled to keep the runner free of unhandled-rejection noise.
const nativeAnimate = Element.prototype.animate;

if (typeof nativeAnimate === 'function') {
  /** Calls the native animate and silences its `finished` rejection; returns the Animation. */
  Element.prototype.animate = function animate(
    this: Element,
    ...args: Parameters<Element['animate']>
  ): Animation {
    const animation = nativeAnimate.apply(this, args);
    animation.finished?.catch(() => undefined);
    return animation;
  };
}
