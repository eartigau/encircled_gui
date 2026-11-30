# Encircled energy

A one-page tool: what fraction of a star's light goes through a circular aperture, and how apertures of other sizes compare with a nominal one.

**https://eartigau.github.io/encircled_gui/**

- **PSF**: FWHM (2.0 arcsec to start with), Moffat profile with its beta, or a Gaussian.
- **Apertures**: 2.2 arcsec (nominal) and 2.0 arcsec to start with. Add, edit or remove any (up to 8), pick another one as nominal, and read sizes as diameters (default) or radii. Each is given as its encircled energy, the difference from the nominal in points, the ratio to it, and the gain or loss in percent.
- **Plots**: encircled energy against aperture size, and against seeing (absolute or relative to nominal).
- **Observatories**: 20 sets of nominal values (FWHM, beta, and the apertures of some instruments, added with a click). The foot of the page lists every value with its source.

## Files

- `index.html`, `style.css`, `theme.css`: the page
- `psf.js`: the closed-form encircled energy and its inverse
- `observatories.js`: the nominal values; add a site there
- `app.js`: the table and the plots

Nothing to build: open `index.html`, or run `python3 -m http.server` in the folder.

## Formulas

For a centred star and an aperture of radius r, with no guiding error, dispersion or central obscuration:

- Moffat: `EE = 1 - (1 + r^2/a^2)^(1 - beta)`, `a = FWHM / (2 sqrt(2^(1/beta) - 1))`, `beta > 1`
- Gaussian: `EE = 1 - exp(-4 ln2 r^2 / FWHM^2)`

## About the nominal values

"Delivered" values are measured on images. "Site" values are the median seeing of the atmosphere alone; images taken with a telescope there are larger. Published Moffat betas were found for Kitt Peak (3.5) and Paranal (2.8); the OMM uses the 3.0 of the PESTO ETC, and the other sites a default of 3.0. Apertures fed by adaptive optics (NIRPS HA) are not described by a seeing-limited profile.
