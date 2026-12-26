// DEL AUTO Services : plaque, envoi de la demande, menu, apparition des blocs.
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

  // Demande de prix : prépare un SMS (mobile) ou un e-mail (ordinateur), envoyé par le visiteur lui-même
  document.querySelectorAll("form[data-devis]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const tel = form.dataset.tel, mail = form.dataset.mail; // coordonnées du garage, écrites par build.py depuis site.config.json
      const lignes = ["Bonjour, je souhaite faire estimer mon véhicule.", "Plaque : " + (d.get("plaque") || "")];
      if (d.get("modele")) lignes.push("Véhicule : " + d.get("modele"));
      if (d.get("kilometrage")) lignes.push("Kilométrage : " + d.get("kilometrage") + " km");
      lignes.push("État : " + (d.get("etat") || ""), "Mon numéro : " + (d.get("telephone") || ""));
      const texte = encodeURIComponent(lignes.join("\n"));
      const mobile = window.matchMedia("(pointer: coarse)").matches;
      const lien = mobile ? "sms:" + tel + "?&body=" + texte
        : "mailto:" + mail + "?subject=" + encodeURIComponent("Demande de prix " + (d.get("plaque") || "")) + "&body=" + texte;
      form.dataset.lien = lien;
      window.location.href = lien;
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
