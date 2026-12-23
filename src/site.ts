export const person = {
  name: 'Jeevan Ankith P',
  email: 'jeevanankith.p@gmail.com',
  github: 'https://github.com/Seimei95',
  linkedin: 'https://www.linkedin.com/in/jeevanankithp',
};

/** Prefix an internal path with the deploy base, so the site also works in a subfolder. */
export const to = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
