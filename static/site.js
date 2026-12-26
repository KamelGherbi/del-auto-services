// DEL AUTO Services : menu, plaque, préparation de la demande (SMS, e-mail ou copie), apparition des blocs.
(() => {
  // Menu mobile
  const burger = document.querySelector(".burger"), nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const ouvert = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(ouvert));
      burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); } });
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
      etat = panneau.querySelector("[data-envoi-etat]");
    // Le cadre prend la hauteur du message, pour qu'il soit lisible en entier avant l'envoi.
    const ajuster = () => { if (panneau.hidden) return; zone.style.height = "auto"; zone.style.height = zone.scrollHeight + 4 + "px"; };
    const preparer = () => {
      const d = new FormData(form);
      const lignes = ["Bonjour, je souhaite faire estimer mon véhicule.", "Plaque : " + (d.get("plaque") || "")];
      if (d.get("modele")) lignes.push("Véhicule : " + d.get("modele"));
      if (d.get("kilometrage")) lignes.push("Kilométrage : " + d.get("kilometrage") + " km");
      lignes.push("État : " + (d.get("etat") || ""), "Mon numéro : " + (d.get("telephone") || ""));
      const message = lignes.join("\n"), code = encodeURIComponent(message);
      zone.value = message;
      sms.href = "sms:" + tel + "?&body=" + code;
      courriel.href = "mailto:" + mail + "?subject=" + encodeURIComponent("Demande de prix " + (d.get("plaque") || "")) + "&body=" + code;
      etat.textContent = "";
      ajuster();
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      preparer();
      panneau.hidden = false;
      ajuster();
      // Un écran tactile ne garantit pas le SMS : il ne change que l'ordre des boutons, les deux modes restent proposés.
      panneau.classList.toggle("envoi--tactile", window.matchMedia("(pointer: coarse)").matches);
      panneau.scrollIntoView({ block: "nearest" });
      panneau.querySelector(".envoi__titre").focus({ preventScroll: true });
    });
    const rafraichir = () => { if (!panneau.hidden) preparer(); };
    form.addEventListener("input", rafraichir);
    form.addEventListener("change", rafraichir);
    copier.addEventListener("click", async () => {
      let copie = false;
      try { await navigator.clipboard.writeText(zone.value); copie = true; } catch (err) {
        zone.focus(); zone.select();
        try { copie = document.execCommand("copy"); } catch (err2) { copie = false; }
      }
      etat.textContent = copie ? "Message copié." : "Copie impossible : sélectionnez le texte du cadre.";
    });
  });

  // Apparition des blocs au défilement
  const blocs = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { blocs.forEach((b) => b.classList.add("is-in")); return; }
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); obs.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  blocs.forEach((b) => obs.observe(b));
})();
