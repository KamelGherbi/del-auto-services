// DEL AUTO Services : menu, plaque, préparation de la demande (SMS, e-mail ou copie), apparition des blocs.
(() => {
  // Menu mobile : un seul réglage pour la classe, aria-expanded et le libellé, quel que soit le moyen de fermer
  const burger = document.querySelector(".burger"), nav = document.getElementById("nav");
  if (burger && nav) {
    const regler = (ouvert) => {
      nav.classList.toggle("is-open", ouvert);
      burger.setAttribute("aria-expanded", String(ouvert));
      burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    };
    burger.addEventListener("click", () => regler(!nav.classList.contains("is-open")));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) regler(false); });
  }

  // Plaque : majuscules, et tirets posés tout seuls pour le format AA-123-AA
  document.querySelectorAll('input[name="plaque"]').forEach((champ) => {
    champ.addEventListener("input", () => {
      const brut = champ.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const m = brut.match(/^([A-Z]{2})(\d{0,3})([A-Z]{0,2})$/);
      champ.value = m ? [m[1], m[2], m[3]].filter(Boolean).join("-") : champ.value.toUpperCase().replace(/[^A-Z0-9 -]/g, "");
    });
  });

  // Kilométrage : espaces des milliers
  document.querySelectorAll('input[name="kilometrage"]').forEach((champ) => {
    champ.addEventListener("input", () => {
      const n = champ.value.replace(/\D/g, "").slice(0, 7);
      champ.value = n ? Number(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ") : "";
    });
  });

  // Demande de prix : prépare le message, puis le visiteur choisit SMS, e-mail ou copie. Le site n'envoie et ne garde rien.
  document.querySelectorAll("form[data-devis]").forEach((form) => {
    const tel = form.dataset.tel, mail = form.dataset.mail; // coordonnées du garage, écrites par build.py depuis site.config.json
    const panneau = form.querySelector("[data-envoi]");
    if (!panneau) return;
    const zone = panneau.querySelector("[data-envoi-msg]"), sms = panneau.querySelector("[data-envoi-sms]"),
      courriel = panneau.querySelector("[data-envoi-mail]"), copier = panneau.querySelector("[data-envoi-copier]"),
      etat = panneau.querySelector("[data-envoi-etat]"), titre = panneau.querySelector(".envoi__titre"),
      actions = panneau.querySelector(".envoi__actions"), aide = panneau.querySelector(".envoi__aide"),
      incomplet = panneau.querySelector("[data-envoi-incomplet]");
    const TITRE = titre.textContent;
    // Plaque et téléphone sont obligatoires : un champ vide ou fait d'espaces ne compte pas.
    const valide = () => {
      const pl = form.elements.plaque, te = form.elements.telephone;
      pl.setCustomValidity(pl.value.replace(/[^A-Za-z0-9]/g, "").length >= 4 ? "" : "Indiquez la plaque du véhicule.");
      te.setCustomValidity(te.value.replace(/\D/g, "").length >= 6 ? "" : "Indiquez un numéro où vous rappeler.");
      return form.checkValidity();
    };
    // Le cadre prend la hauteur du message, pour qu'il soit lisible en entier avant l'envoi.
    const ajuster = () => { if (panneau.hidden || zone.hidden) return; zone.style.height = "auto"; zone.style.height = zone.scrollHeight + 4 + "px"; };
    // Formulaire plus valide : plus de message, plus de lien, plus de copie, tant que ce n'est pas corrigé.
    const bloquer = () => {
      zone.value = ""; sms.removeAttribute("href"); courriel.removeAttribute("href"); copier.disabled = true; etat.textContent = "";
      [zone, actions, aide].forEach((el) => { el.hidden = true; });
      incomplet.hidden = false; titre.textContent = "Votre demande est incomplète.";
    };
    const preparer = () => {
      if (!valide()) { bloquer(); return; }
      const d = new FormData(form);
      const lignes = ["Bonjour, je souhaite faire estimer mon véhicule.", "Plaque : " + (d.get("plaque") || "").trim()];
      if ((d.get("modele") || "").trim()) lignes.push("Véhicule : " + d.get("modele").trim());
      if (d.get("kilometrage")) lignes.push("Kilométrage : " + d.get("kilometrage") + " km");
      lignes.push("État : " + (d.get("etat") || ""), "Mon numéro : " + (d.get("telephone") || "").trim());
      const message = lignes.join("\n"), code = encodeURIComponent(message);
      zone.value = message;
      sms.href = "sms:" + tel + "?&body=" + code;
      courriel.href = "mailto:" + mail + "?subject=" + encodeURIComponent("Demande de prix " + (d.get("plaque") || "").trim()) + "&body=" + code;
      copier.disabled = false; etat.textContent = "";
      [zone, actions, aide].forEach((el) => { el.hidden = false; });
      incomplet.hidden = true; titre.textContent = TITRE;
      ajuster();
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!valide()) { form.reportValidity(); return; }
      panneau.hidden = false;
      preparer();
      // Un écran tactile ne garantit pas le SMS : il ne change que l'ordre des boutons, les deux modes restent proposés.
      panneau.classList.toggle("envoi--tactile", window.matchMedia("(pointer: coarse)").matches);
      panneau.scrollIntoView({ block: "nearest" });
      titre.focus({ preventScroll: true });
    });
    const rafraichir = () => { valide(); if (!panneau.hidden) preparer(); };
    form.addEventListener("input", rafraichir);
    form.addEventListener("change", rafraichir);
    copier.addEventListener("click", async () => {
      if (copier.disabled || !zone.value) return;
      let copie = false;
      try { await navigator.clipboard.writeText(zone.value); copie = true; } catch (err) {
        zone.focus(); zone.select();
        try { copie = document.execCommand("copy"); } catch (err2) { copie = false; }
      }
      etat.textContent = copie ? "Message copié." : "Copie impossible : sélectionnez le texte du cadre.";
    });
  });

  // Apparition des blocs au défilement. Les blocs ne sont masqués (classe « js » sur la page) qu'une fois ce mécanisme prêt :
  // si ce script ne se charge pas ou s'arrête avant cette ligne, tout le contenu reste visible.
  const blocs = [...document.querySelectorAll(".reveal")];
  if (!("IntersectionObserver" in window) || !blocs.length) return;
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); obs.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  const bas = window.innerHeight;
  blocs.forEach((b) => { if (b.getBoundingClientRect().top < bas) b.classList.add("is-in"); }); // déjà à l'écran ou au-dessus : jamais masqué
  document.documentElement.classList.add("js");
  blocs.forEach((b) => { if (!b.classList.contains("is-in")) obs.observe(b); });
})();
