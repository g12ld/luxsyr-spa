/* =========================================================
   LUXSYR SPA — official price list menu
   All nine collections are rendered at once from the printed menu.
   ========================================================= */
(function(){
  'use strict';

  const RM = '<small>RM</small>';
  const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const COLLECTIONS = [
    {
      id: 'totok',
      tab: 'Totok Wajah',
      no: '01',
      kicker: 'Traditional facial acupressure · Signature rituals',
      title: 'Signature Totok Wajah Collection',
      intro: 'Rooted in traditional facial acupressure, each ritual is thoughtfully designed to release tension and restore inner calm.',
      items: [
        {
          name: 'Signature Luxsyr Treatment',
          price: '228',
          featured: true,
          tag: 'The signature ritual',
          desc: 'Our signature Premium Totok Wajah massage, paired with your choice of Diamond Peel or Velvet Skin Facial for complete renewal.',
          details: [
            {label: 'Choice of one', items: ['Diamond Peel Facial (Microdermabrasion)', 'Velvet Skin Facial (Dermaplaning)']},
            {label: 'Signature ritual', items: ['Premium Totok Wajah massage', 'Complete facial renewal']}
          ]
        },
        {
          name: 'Premium Totok Wajah',
          price: '138',
          desc: 'A traditional facial acupressure massage experience focusing on the face, neck, head, shoulders and upper chest — designed to provide deep relaxation while easing facial and upper-body tension.',
          details: [
            {label: 'Treatment includes', items: ['Facial acupressure massage', 'Head & neck massage', 'Shoulder massage', 'Upper chest massage']}
          ]
        },
        {
          name: 'Luxurious Totok Wajah',
          price: '188',
          desc: 'An enhanced Totok Wajah experience combining our signature facial acupressure massage with professional dermaplaning and LED light therapy for a more complete facial experience.',
          details: [
            {label: 'Treatment includes', items: ['Premium Totok Wajah massage', 'Dermaplaning', 'LED light therapy mask']}
          ]
        }
      ],
      upgrade: {
        label: "Exclusive founder's signature upgrade",
        title: 'Premium Totok Wajah by Ms. Syuhadah',
        price: '50',
        prefix: '+',
        desc: 'An additional charge applies when specifically requested. Complimentary when Ms. Syuhadah personally performs the treatment due to therapist unavailability.'
      }
    },
    {
      id: 'lash',
      tab: 'Lash Lift',
      no: '02',
      kicker: 'Naturally lifted · Effortlessly defined',
      title: 'Luxsyr Korean Lash Lift',
      intro: 'Enhance your own natural lashes with a gentle Korean lifting technique — a soft, elegant lift from the root, without extensions.',
      items: [
        {
          name: 'Korean Lash Lift',
          price: '118',
          desc: 'A precision Korean lash lift that gently lifts and curls your natural lashes from the root — opening the eye area for a brighter, longer-looking, naturally lifted finish that complements your everyday routine.',
          details: [
            {label: 'Perfect for', items: ['Straight or downward-pointing lashes', 'A soft, natural everyday look', 'Low-maintenance beauty']},
            {label: 'The experience', items: ['Gentle, non-invasive application', 'Uses your natural lashes only', 'Customised curl to suit your eye shape']}
          ]
        },
        {
          name: 'Korean Lash Lift + Tint',
          price: '138',
          desc: 'Our signature Korean Lash Lift, elevated with a rich lash tint — adding deeper colour and fuller-looking definition for a naturally striking, mascara-like finish from morning to night.',
          details: [
            {label: 'Includes', items: ['Korean Lash Lift', 'Lash tint for deeper colour']},
            {label: 'Best for', items: ['Light or pale natural lashes', 'A defined, eye-opening finish']}
          ]
        }
      ],
      notes: [
        {label: 'Before your visit', text: 'Arrive with clean, mascara-free lashes and skip waterproof eye makeup on the day.'},
        {label: 'Aftercare', text: 'Keep lashes dry for the first 24 hours and avoid rubbing or heavy oil-based removers.'},
        {label: 'Longevity', text: 'Results typically last 6–8 weeks, following your natural lash growth cycle.'}
      ]
    },
    {
      id: 'facial',
      tab: 'Facial & Glow',
      no: '03',
      kicker: 'Glow & radiance · Classic facial',
      title: 'Classic Facial & Glow Radiance',
      intro: 'From comforting facial classics to luminous glow rituals — tailored to leave your skin refreshed and radiant.',
      items: [
        {
          name: 'Luxsyr Glow Facial', price: '158',
          desc: 'Dermaplaning paired with a brightening serum and nourishing facial mask for instantly fresh, luminous skin.',
          bestFor: 'Dull skin in need of an instant glow boost.'
        },
        {
          name: 'Vitamin C Facial', price: '158',
          desc: 'Vitamin C-focused skincare that refreshes tired-looking skin and supports a brighter, more radiant-looking complexion.',
          bestFor: 'Uneven-looking tone and dullness.'
        },
        {
          name: 'Oxygen Infusion Facial', price: '158',
          desc: 'Oxygen-based serum infusion that delivers active skincare serums deep into the skin while replenishing hydration.',
          bestFor: 'Dehydrated, tired or lacklustre skin.'
        },
        {
          name: 'Relaxing Facial', price: '138',
          desc: 'Essential facial care paired with a soothing facial massage to refresh your skin while melting away everyday tension.',
          bestFor: 'First-time facial guests and stress relief.'
        },
        {
          name: 'Diamond Peel Facial', price: '138',
          desc: 'Microdermabrasion with a diamond-tip machine to gently exfoliate the outermost skin layer and refine skin texture.',
          bestFor: 'Rough texture, clogged pores and dullness.'
        },
        {
          name: 'Velvet Skin Facial', price: '138',
          desc: 'Professional dermaplaning that removes surface dead skin cells and fine facial hair, leaving skin silky-smooth.',
          bestFor: 'Peach-fuzz removal and a smooth makeup canvas.'
        }
      ]
    },
    {
      id: 'targeted',
      tab: 'Targeted Skin',
      no: '04',
      kicker: 'Focused correction · Personalised care',
      title: 'Targeted Skin Treatments',
      intro: "Precision facials tailored to specific skin concerns — each ritual targets your skin's unique needs for clearer, balanced skin.",
      items: [
        {
          name: 'Acne Detox Therapy', price: '258',
          desc: 'Designed for oily, congested and breakout-prone skin, combining exfoliation, deep-cleansing and acne-focused care.',
          details: [
            {label: 'Treatment includes', items: ['Diamond Peel', 'Acne Detox Peel', 'Manual Extraction (where suitable)', 'High Frequency']},
            {label: 'Treatment focus', items: ['Excess oil & congestion', 'Blackheads & whiteheads', 'Breakout-prone skin']}
          ]
        },
        {
          name: 'Skin Barrier Restoration Facial', price: '258',
          desc: 'A restorative, hydration-focused facial that replenishes moisture and comforts dry, dehydrated or sensitised skin.',
          details: [
            {label: 'Treatment approach', items: ['Hydration-focused skincare', 'Moisture replenishment', 'Conditioning care']},
            {label: 'Treatment focus', items: ['Dry, dehydrated or tight skin', 'Supporting skin moisture balance', 'Comforting sensitised skin']}
          ]
        },
        {
          name: 'Skin Resurfacing Facial', price: '258',
          desc: 'Combines resurfacing techniques to refine the look of roughness, uneven texture and surface irregularities.',
          details: [
            {label: 'Treatment includes', items: ['Diamond Peel', 'Dermaplaning', 'Manual Extraction', 'Microneedling']},
            {label: 'Treatment focus', items: ['Uneven or rough texture', 'Selected post-acne texture', 'Surface irregularities']}
          ]
        }
      ],
      notes: [
        {label: 'Personalised skin consultation', text: 'Not sure which targeted treatment suits your skin? Our therapists will assess your skin condition before every session and recommend the most suitable ritual for you.'}
      ]
    },
    {
      id: 'advanced',
      tab: 'Advanced Skin',
      no: '05',
      kicker: 'Advanced renewal · Corrective skin science',
      title: 'Advanced Skin Treatments',
      intro: 'Our most intensive corrective rituals — combining professional resurfacing and advanced renewal techniques for visible skin transformation.',
      items: [
        {
          name: 'Skin Repair & Brightening Chemical Peel', price: '358',
          desc: 'An advanced skin-renewal ritual to improve the look of uneven tone, post-acne marks and visible pigmentation — revealing a brighter, more refined complexion.',
          details: [
            {label: 'Includes', items: ['Chemical Peel', 'Microneedling']},
            {label: 'Best for', items: ['Uneven skin tone', 'Post-acne marks', 'Visible pigmentation']}
          ]
        },
        {
          name: 'Advanced Skin & Scar Correction', price: '458',
          desc: 'Our most intensive corrective ritual for visible acne scarring, uneven texture and persistent post-acne marks — layered renewal for deeper skin refinement.',
          details: [
            {label: 'Includes', items: ['Diamond Peel', 'Chemical Peel', 'Microneedling']},
            {label: 'Best for', items: ['Acne scarring & uneven texture', 'Persistent post-acne marks']}
          ]
        }
      ],
      notes: [
        {label: 'Consultation', text: 'Every advanced treatment begins with a personalised skin assessment.'},
        {label: 'Aftercare', text: 'Keep skin well hydrated and use sunscreen diligently following your session.'},
        {label: 'Recovery', text: "Mild redness may occur temporarily, depending on your skin's sensitivity."}
      ]
    },
    {
      id: 'henna',
      tab: 'Henna',
      no: '06',
      kicker: 'Artistry · Tradition · Intricate adornment',
      title: 'Henna Collection',
      intro: 'Timeless henna artistry applied with care and precision — intricate patterns to adorn your special moments.',
      items: [
        {
          name: 'Henna Arts', price: '10+',
          desc: 'Beautiful decorative henna designs for hands and body — tailored from simple, elegant motifs to intricate patterns for your special occasion.',
          bestLabel: 'Price guide',
          bestFor: 'Starts from RM 10 and varies depending on design size and intricacy.'
        },
        {
          name: 'Henna Nails', price: '15',
          desc: 'Delicate henna artistry for the nails — a graceful, natural adornment that pairs beautifully with your favourite looks.'
        }
      ],
      notes: [
        {label: 'Before you book', text: 'Feel free to share your inspiration photos or preferred motifs with us when booking, so our artist can prepare for your session.'}
      ]
    },
    {
      id: 'nails',
      tab: 'Nail Care',
      no: '07',
      kicker: 'Polished · Pampered · Beautifully finished',
      title: 'Luxsyr Nail Care',
      intro: 'From express touch-ups to luxurious gel finishes — meticulous nail care tailored to your personal style.',
      layout: 'nails',
      nailRows: [
        {name: 'Manicure', prices: ['28', '48', '68']},
        {name: 'Pedicure', prices: ['38', '58', '78']},
        {name: 'Manicure + Pedicure', prices: ['58', '98', '128']}
      ],
      styles: [
        {name: 'Express', text: 'Quick, neat and polished for days on the go.'},
        {name: 'Classic', text: 'Traditional manicure & pedicure indulgence.'},
        {name: 'Gel nail care', text: 'Long-lasting gel colour with a high-gloss finish.'}
      ],
      addons: [
        {name: 'Cat Eye', price: '20'},
        {name: 'Matte Finish', price: '10'},
        {name: 'Nail Design', price: '5–20+'},
        {name: 'French Tips', price: '15'},
        {name: 'Gems', price: '5–20+'},
        {name: 'Gel Removal', price: '20'}
      ],
      notes: [
        {label: 'A little note', text: 'Nail design and gem pricing varies by intricacy — our nail artists will share an exact quote before starting your set.'}
      ]
    },
    {
      id: 'waxing',
      tab: 'Waxing',
      no: '08',
      kicker: 'Silky smooth · Gentle care',
      title: 'Luxsyr Waxing',
      intro: 'Gentle, hygienic waxing rituals performed with precision to leave your skin feeling soft, smooth, and comfortable.',
      layout: 'waxing',
      waxItems: [
        {name: 'Upper Lips', price: '8'},
        {name: 'Underarm', price: '18'},
        {name: 'Half Arm', price: '38'},
        {name: 'Half Leg', price: '48'},
        {name: 'Full Arm', price: '68'},
        {name: 'Full Leg', price: '88'}
      ],
      combos: [
        {label: 'Package combo', title: 'Half Arm + Half Leg', note: 'Arm & leg combo', price: '78', alt: false},
        {label: 'Package combo', title: 'Full Arm + Full Leg', note: 'Free underarm included', price: '138', alt: true}
      ],
      notes: [
        {label: 'Before', text: 'Let hair grow to roughly 5 mm for a cleaner, more comfortable result.'},
        {label: 'After', text: 'Avoid hot showers, saunas and tight clothing on freshly waxed skin for 24 hours.'},
        {label: 'Aftercare', text: 'Moisturise daily and gently exfoliate after a few days to keep skin silky.'}
      ]
    },
    {
      id: 'wellness',
      tab: 'Body & Wellness',
      no: '09',
      kicker: 'Restore · Unwind · Rejuvenate',
      title: 'Body & Wellness Collection',
      intro: 'Escape into deep relaxation with restorative body rituals designed to ease tired muscles, smooth the skin, and renew your energy.',
      items: [
        {
          name: 'Body Massage · 1 Hour', price: '98',
          desc: 'Soothing full-body massage to release tension and calm the mind.',
          bestFor: 'A reset for a busy day.'
        },
        {
          name: 'Body Massage · 1.5 Hours', price: '148',
          desc: 'An extended ritual allowing deeper relaxation and unhurried muscle relief.',
          bestFor: 'When you need a little more time.'
        },
        {
          name: 'Body Massage · 2 Hours', price: '178',
          desc: 'Our most indulgent body massage experience for complete mind-body restoration.',
          bestFor: 'Total, unhurried restoration.'
        },
        {
          name: 'Body Scrub', price: '68',
          desc: 'Gentle exfoliation to polish away dull surface skin, leaving your body feeling silky-soft, refreshed and renewed.'
        },
        {
          name: 'Sauna', price: '38',
          desc: 'Warm, enveloping heat to soothe tired muscles, encourage relaxation and prepare your body for deep rest.'
        }
      ],
      notes: [
        {label: 'Wellness pairing', text: 'Add an Aromatherapy Body Massage upgrade (RM 50) to selected rituals, or pair your visit with our Signature Totok Wajah for head-to-toe serenity.'}
      ]
    }
  ];

  /* ---------------- menu render helpers ---------------- */
  function detailsHTML(details){
    if (!details || !details.length) return '';
    return '<div class="m-details">' + details.map((g) =>
      '<div class="m-group"><span class="m-label">' + esc(g.label) + '</span><ul class="m-list">' +
      g.items.map((li) => '<li>' + esc(li) + '</li>').join('') + '</ul></div>'
    ).join('') + '</div>';
  }

  function itemHTML(item){
    const best = item.bestFor
      ? '<p class="m-best"><span>' + esc(item.bestLabel || 'Best for') + '</span>' + esc(item.bestFor) + '</p>'
      : '';
    return '<article class="m-item' + (item.featured ? ' featured' : '') + '">' +
      (item.tag ? '<span class="m-tag">' + esc(item.tag) + '</span>' : '') +
      '<div class="m-head"><h4>' + esc(item.name) + '</h4><span class="m-dots" aria-hidden="true"></span>' +
      '<div class="m-price">' + RM + esc(item.price) + '</div></div>' +
      '<p class="m-desc">' + esc(item.desc) + '</p>' +
      detailsHTML(item.details) + best +
      '</article>';
  }

  function notesHTML(notes){
    if (!notes || !notes.length) return '';
    return '<div class="m-notes">' + notes.map((n) =>
      '<p><strong>' + esc(n.label) + '</strong>' + esc(n.text) + '</p>'
    ).join('') + '</div>';
  }

  function upgradeHTML(up){
    if (!up) return '';
    return '<div class="m-upgrade">' +
      '<span class="u-label">' + esc(up.label) + '</span>' +
      '<div class="u-row"><strong>' + esc(up.title) + '</strong><span class="u-dots" aria-hidden="true"></span>' +
      '<span class="u-price">' + esc(up.prefix || '') + ' ' + RM + esc(up.price) + '</span></div>' +
      '<p>' + esc(up.desc) + '</p>' +
      '</div>';
  }

  function nailLayout(c){
    const rows = c.nailRows.map((r) =>
      '<tr><td>' + esc(r.name) + '</td>' + r.prices.map((p) => '<td>' + RM + esc(p) + '</td>').join('') + '</tr>'
    ).join('');
    const table = '<table class="m-nail-table"><thead><tr><th>Ritual</th>' +
      '<th><span>Express</span><small>Quick &amp; neat</small></th>' +
      '<th><span>Classic</span><small>Traditional</small></th>' +
      '<th><span>Gel</span><small>High-gloss finish</small></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>';
    const styles = '<div class="m-styles">' + c.styles.map((s) =>
      '<div class="m-style"><span>' + esc(s.name) + '</span><p>' + esc(s.text) + '</p></div>'
    ).join('') + '</div>';
    const addons = '<div class="m-subhead">Nail add-ons</div><div class="m-addons">' + c.addons.map((a) =>
      '<div class="m-addon"><span>' + esc(a.name) + '</span><span class="m-dots" aria-hidden="true"></span><b>' + RM + esc(a.price) + '</b></div>'
    ).join('') + '</div>';
    return table + styles + addons + notesHTML(c.notes);
  }

  function waxLayout(c){
    const list = '<div class="m-wax-grid">' + c.waxItems.map((w) =>
      '<div class="m-wax-row"><span>' + esc(w.name) + '</span><span class="m-dots" aria-hidden="true"></span><b>' + RM + esc(w.price) + '</b></div>'
    ).join('') + '</div>';
    const combos = '<div class="m-combos">' + c.combos.map((k) =>
      '<div class="m-combo' + (k.alt ? ' alt' : '') + '"><span class="k">' + esc(k.label) + '</span>' +
      '<div class="row"><h4>' + esc(k.title) + '</h4><b>' + RM + esc(k.price) + '</b></div><p>' + esc(k.note) + '</p></div>'
    ).join('') + '</div>';
    return list + combos + notesHTML(c.notes);
  }

  function sectionHTML(c){
    let body;
    if (c.layout === 'nails') body = nailLayout(c);
    else if (c.layout === 'waxing') body = waxLayout(c);
    else body = c.items.map(itemHTML).join('') + upgradeHTML(c.upgrade) + notesHTML(c.notes);
    return '<section class="collection" id="c-' + c.id + '" aria-labelledby="ct-' + c.id + '">' +
      '<header class="collection-head"><span class="c-no" aria-hidden="true">' + esc(c.no) + '</span>' +
      '<div class="c-titles"><span class="c-kicker">' + esc(c.kicker) + '</span><h3 id="ct-' + c.id + '">' + esc(c.title) + '</h3></div></header>' +
      '<p class="c-intro">' + esc(c.intro) + '</p>' +
      '<div class="collection-body">' + body + '</div>' +
      '</section>';
  }

  const indexEl = document.getElementById('menuIndex');
  const listEl = document.getElementById('menuList');
  if (indexEl){
    indexEl.innerHTML = COLLECTIONS.map((c) =>
      '<a href="#c-' + c.id + '"><span>' + esc(c.no) + '</span>' + esc(c.tab) + '</a>'
    ).join('');
  }
  if (listEl){
    listEl.innerHTML = COLLECTIONS.map(sectionHTML).join('');
  }
})();
