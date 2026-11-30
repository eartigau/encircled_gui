/*
 * Encircled energy of a circular, centred PSF, in closed form.
 * r and fwhm share the same unit (arcsec here); r is a RADIUS.
 *
 * Moffat:   I(r) = (beta-1)/(pi a^2) (1 + r^2/a^2)^-beta,  a = fwhm / (2 sqrt(2^(1/beta) - 1))
 *           EE(r) = 1 - (1 + r^2/a^2)^(1-beta),  beta > 1 (the total flux diverges otherwise)
 * Gaussian: EE(r) = 1 - exp(-4 ln2 r^2 / fwhm^2)
 */
(function (root) {
  const moffatAlpha = (fwhm, beta) => fwhm / (2 * Math.sqrt(Math.expm1(Math.LN2 / beta)));

  function ee(r, p) {
    if (p.profile === 'gaussian') return -Math.expm1(-4 * Math.LN2 * (r / p.fwhm) ** 2);
    const a = moffatAlpha(p.fwhm, p.beta);
    return -Math.expm1((1 - p.beta) * Math.log1p((r / a) ** 2));
  }

  // radius that holds a fraction f of the flux
  function radiusAt(f, p) {
    if (p.profile === 'gaussian') return p.fwhm * Math.sqrt(-Math.log1p(-f) / (4 * Math.LN2));
    return moffatAlpha(p.fwhm, p.beta) * Math.sqrt(Math.expm1(Math.log1p(-f) / (1 - p.beta)));
  }

  const api = { ee, radiusAt, moffatAlpha };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PSF = api;
})(this);
