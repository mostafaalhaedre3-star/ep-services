/* Edit contact details, links and portfolio items here. */
window.EP_CONFIG = {
  whatsapp: '9647838455282',     // international format, no + or zeros
  phoneDisplay: '07838455282',
  telegram: '',                  // e.g. 'https://t.me/your_username' (empty = shown as "soon")
  socials: [                     // add real URLs; empty url = hidden
    { name: 'Facebook', url: '' },
    { name: 'Instagram', url: '' },
    { name: 'YouTube', url: '' }
  ],
  // Portfolio: cat = category index (0 reports, 1 electrical, 2 electronics, 3 simulation, 4 designs).
  // Replace placeholders: put an image in assets/work/, then set img, title, desc (strings) and placeholder:false.
  portfolio: [
    { cat: 0, img: '', title: '', desc: '', placeholder: true },
    { cat: 1, img: '', title: '', desc: '', placeholder: true },
    { cat: 2, img: '', title: '', desc: '', placeholder: true },
    { cat: 3, img: '', title: '', desc: '', placeholder: true },
    { cat: 4, img: '', title: '', desc: '', placeholder: true }
  ]
};
