// Bộ icon DropHop "Bưu cục": khung 24px, nét 1.8 bo tròn, mực + một điểm nhấn cam.
const I = {
  // loại file
  video: '<rect x="3" y="5" width="18" height="14" rx="2.5" class="s"/><path d="M10 9.2v5.6l4.8-2.8z" class="a"/>',
  amthanh: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" class="s"/><path d="M12 4v16" class="sa"/>',
  anh: '<rect x="3" y="4.5" width="18" height="15" rx="2.5" class="s"/><path d="M3.5 17l5-5 4 4 3-3 5 5" class="s"/><circle cx="16" cy="9" r="2" class="a"/>',
  phude: '<rect x="3" y="5" width="18" height="14" rx="2.5" class="s"/><path d="M7 12.5h6M7 15.5h10" class="s"/><path d="M15.5 12.5h1.5" class="sa"/>',
  tailieu: '<path d="M6 3h8l5 5v11.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z" class="s"/><path d="M14 3v5h5z" class="a"/><path d="M8.5 13h7M8.5 16.5h5" class="s"/>',
  filenen: '<path d="M6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z" class="s"/><path d="M12 3v2M12 7v2M12 11v2" class="sa"/><rect x="10" y="14" width="4" height="4" rx="1" class="a"/>',
  bocai: '<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z" class="s"/><path d="M4 7.2l8 4.2 8-4.2M12 11.4V21" class="s"/><path d="M12 2.5v5M9.8 5.5L12 7.7l2.2-2.2" class="sa"/>',
  khac: '<path d="M6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z" class="s"/><circle cx="8.5" cy="12" r="1.3" class="a"/><circle cx="12" cy="12" r="1.3" class="a"/><circle cx="15.5" cy="12" r="1.3" class="a"/>',
  trung: '<rect x="8" y="3" width="12" height="15" rx="2" class="s"/><path d="M16 21H6a2 2 0 0 1-2-2V7" class="s"/><path d="M11 9.5h6M11 12.5h4" class="sa"/>',
  // token mẫu tên
  ngay: '<rect x="3.5" y="5" width="17" height="15" rx="2.5" class="s"/><path d="M3.5 10h17M8 3v4M16 3v4" class="s"/><rect x="13" y="13" width="4" height="4" rx="1" class="a"/>',
  nguon: '<circle cx="12" cy="12" r="8.5" class="s"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.6 5.2 3.6 8.5s-1 6.1-3.6 8.5c-2.6-2.4-3.6-5.2-3.6-8.5s1-6.1 3.6-8.5z" class="s"/><circle cx="12" cy="12" r="1.8" class="a"/>',
  ten: '<path d="M4 19l5-14h1l5 14M6 14.5h7" class="s"/><path d="M17 11v8M17 11h3" class="sa"/>',
  loai: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" class="s"/><circle cx="17" cy="7" r="3.5" class="a"/><path d="M7 13.5l3.8 6.5H3.2z" class="s"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" class="s"/>',
  cua: '<path d="M4 10a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v10H4z" class="s"/><path d="M8 11h8" class="s"/><rect x="10" y="14" width="4" height="6" class="a"/>',
  // giao diện
  thumuc: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.7l2 2.2h7.3A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" class="s"/>',
  nhatky: '<path d="M8 6h12M8 12h12M8 18h7" class="s"/><circle cx="4" cy="6" r="1.2" class="a"/><circle cx="4" cy="12" r="1.2" class="a"/><circle cx="4" cy="18" r="1.2" class="a"/>',
  dung: '<rect x="6.5" y="5" width="3.8" height="14" rx="1.2" class="s"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2" class="s"/>',
  chay: '<path d="M7 4.5v15l12-7.5z" class="s"/>',
  caidat: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9" class="s"/><circle cx="15" cy="7" r="2.2" class="a"/><circle cx="9" cy="17" r="2.2" class="a"/>',
  them: '<path d="M12 5v14M5 12h14" class="s"/>',
  muiten: '<path d="M4 12h15M13 6l6 6-6 6" class="s"/>',
  xuat: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5" class="sa"/><path d="M4 14v4.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V14" class="s"/>',
  nhap: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5" class="sa"/><path d="M4 14v4.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V14" class="s"/>',
  dongbo: '<path d="M20 8a8 8 0 0 0-14.5-2M4 16a8 8 0 0 0 14.5 2" class="s"/><path d="M5 2.5V6.5h4M19 21.5v-4h-4" class="sa"/>',
};
(function () {
  const defs = Object.entries(I).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><style>
  .s{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .sa{fill:none;stroke:var(--accent,#EE7B1F);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .a{fill:var(--accent,#EE7B1F)}
  </style><defs>${defs}
  <symbol id="logo" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="15" fill="#1E1B16"/>
   <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="#4A4237" stroke-width="2"/>
   <path d="M12 38 L12 51 Q12 54 15 54 L49 54 Q52 54 52 51 L52 38" fill="none" stroke="#FBF6EC" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="13" cy="25" r="3" fill="#F5A524"/><circle cx="19" cy="15" r="3" fill="#F5A524"/><circle cx="28" cy="10" r="3" fill="#F5A524"/>
   <rect x="32" y="20" width="20" height="24" rx="3.5" fill="#F5A524" transform="rotate(14 42 32)"/>
   <path d="M44 20.5 l6 6" stroke="#1E1B16" stroke-width="0" />
  </symbol>
  <symbol id="logo-nho" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="14" fill="#1E1B16"/>
   <rect x="3.5" y="3.5" width="57" height="57" rx="13" fill="none" stroke="#5A5044" stroke-width="3"/>
   <path d="M11 36 L11 50 Q11 54 15 54 L49 54 Q53 54 53 50 L53 36" fill="none" stroke="#FBF6EC" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="15" cy="17" r="5" fill="#F5A524"/>
   <rect x="28" y="12" width="24" height="29" rx="4" fill="#F5A524" transform="rotate(14 40 26)"/>
  </symbol>
  <symbol id="logo-dung" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="14" fill="#6B655B"/>
   <path d="M11 36 L11 50 Q11 54 15 54 L49 54 Q53 54 53 50 L53 36" fill="none" stroke="#E6E1D8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
   <rect x="28" y="12" width="24" height="29" rx="4" fill="#B9B2A6" transform="rotate(14 40 26)"/>
  </symbol>
  <symbol id="logo-cam" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="14" fill="#F5A524"/>
   <path d="M11 36 L11 50 Q11 54 15 54 L49 54 Q53 54 53 50 L53 36" fill="none" stroke="#1E1B16" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="15" cy="17" r="5" fill="#1E1B16"/>
   <rect x="28" y="12" width="24" height="29" rx="4" fill="#FFFFFF" transform="rotate(14 40 26)"/>
  </symbol>
  <symbol id="bento" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="15" fill="#1E1B16"/>
   <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="#4A4237" stroke-width="2"/>
   <rect x="9" y="27" width="25" height="28" rx="6" fill="#F4876A"/>
   <rect x="38" y="43" width="17" height="12" rx="4.5" fill="#7CC576"/>
   <rect x="38" y="27" width="17" height="12" rx="4.5" fill="#3D372E"/>
   <circle cx="13" cy="17" r="2.6" fill="#F5A524"/><circle cx="21" cy="11" r="2.6" fill="#F5A524"/><circle cx="29.5" cy="8.5" r="2.6" fill="#F5A524"/>
   <rect x="38.5" y="6" width="15" height="18" rx="3" fill="#F5A524" transform="rotate(16 46 15)"/>
  </symbol>
  <symbol id="bento-nho" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="14" fill="#1E1B16"/>
   <rect x="3.5" y="3.5" width="57" height="57" rx="13" fill="none" stroke="#5A5044" stroke-width="3"/>
   <rect x="8" y="28" width="26" height="28" rx="6" fill="#F4876A"/>
   <rect x="38" y="44" width="18" height="12" rx="4.5" fill="#7CC576"/>
   <rect x="37" y="5" width="19" height="23" rx="4" fill="#F5A524" transform="rotate(14 46 16)"/>
   <circle cx="16" cy="15" r="4.5" fill="#F5A524"/>
  </symbol>
  <symbol id="bento-dung" viewBox="0 0 64 64">
   <rect x="2" y="2" width="60" height="60" rx="14" fill="#6B655B"/>
   <rect x="8" y="28" width="26" height="28" rx="6" fill="#B9B2A6"/>
   <rect x="38" y="44" width="18" height="12" rx="4.5" fill="#B9B2A6"/>
   <rect x="38" y="28" width="18" height="12" rx="4.5" fill="#57524A"/>
  </symbol>
  <symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="s"/><path d="M12 11v5.5" class="s"/><circle cx="12" cy="7.6" r="1.3" fill="currentColor"/></symbol>
  <symbol id="i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" class="s"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" class="s"/></symbol>
  <symbol id="i-bo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="s"/><path d="M8 12h8" class="s"/></symbol>
  </defs></svg>`);
})();
function ic(name, size, cls) { return `<svg class="ic ${cls || ''}" width="${size || 18}" height="${size || 18}" aria-hidden="true"><use href="#i-${name}"/></svg>`; }
document.querySelectorAll('[data-ic]').forEach(el => { el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic, +el.dataset.s || 18)); });
