# Génère les modèles Brevo de la boutique (HTML sobre, Arial, fond blanc) dans public/modeles-mails/.
# Brevo les importe depuis https://www.aubatife.fr/modeles-mails/<id>.html (Modèles transactionnels).
# Lancer : python3 emails/generer.py
import os

SITE = "https://www.aubatife.fr"
CONTACT = "contact@aubatife.fr"
POLICE = "Arial,Helvetica,sans-serif"
ENCRE, GRIS, FILET, FOND, ACCENT = "#1f1f1f", "#6b6b6b", "#e6e6e6", "#f5f5f3", "#a3305b"
ICI = os.path.dirname(os.path.abspath(__file__))


def gabarit(contenu, apercu=""):
    return f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>Aubatifé</title></head>
<body style="margin:0;padding:0;background:{FOND};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">{apercu}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:{FOND};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid {FILET};">
<tr><td align="center" style="padding:26px 32px 22px;border-bottom:1px solid {FILET};">
<a href="{SITE}" style="text-decoration:none;"><img src="{SITE}/mails/sceau.png" width="96" height="96" alt="Aubatifé, Augustin, Baptiste, Timothée et Félix" style="display:block;width:96px;height:96px;border:0;margin:0 auto 12px;"></a>
<a href="{SITE}" style="font-family:{POLICE};font-size:16px;font-weight:bold;letter-spacing:4px;color:{ENCRE};text-decoration:none;">AUBATIFÉ</a>
</td></tr>
<tr><td style="padding:30px 32px 32px;font-family:{POLICE};font-size:15px;line-height:1.6;color:{ENCRE};">
{contenu}
</td></tr>
<tr><td align="center" style="padding:20px 32px 24px;border-top:1px solid {FILET};font-family:{POLICE};font-size:12px;line-height:1.7;color:{GRIS};">
Aubatifé · Vêtements d'enfants cousus main à Nantes<br>
<a href="{SITE}" style="color:{GRIS};">aubatife.fr</a> · <a href="mailto:{CONTACT}" style="color:{GRIS};">{CONTACT}</a>
</td></tr>
</table>
</td></tr></table>
</body></html>"""


def h1(t):
    return f'<h1 style="margin:0 0 16px;font-family:{POLICE};font-size:22px;line-height:1.3;font-weight:bold;color:{ENCRE};">{t}</h1>'


def p(t, petit=False):
    style = f"font-size:13px;color:{GRIS};" if petit else f"font-size:15px;color:{ENCRE};"
    return f'<p style="margin:0 0 14px;font-family:{POLICE};line-height:1.6;{style}">{t}</p>'


def h2(t):
    return f'<h2 style="margin:26px 0 10px;font-family:{POLICE};font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:{GRIS};">{t}</h2>'


def bouton(texte, href):
    return f"""<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 8px;"><tr>
<td align="center" style="background:{ACCENT};border-radius:4px;"><a href="{href}" style="display:inline-block;padding:12px 26px;font-family:{POLICE};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">{texte}</a></td>
</tr></table>"""


def filet():
    return f'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-top:1px solid {FILET};font-size:0;line-height:0;">&nbsp;</td></tr></table>'


def infos(lignes):
    """Petit tableau libellé / valeur (n° de commande, date…)."""
    rangs = "".join(
        f'<tr><td style="padding:3px 0;font-family:{POLICE};font-size:14px;color:{GRIS};width:45%;">{a}</td>'
        f'<td style="padding:3px 0;font-family:{POLICE};font-size:14px;color:{ENCRE};text-align:right;">{b}</td></tr>'
        for a, b in lignes)
    return f'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 6px;">{rangs}</table>'


def articles(prix=True):
    """Boucle Brevo sur params.lignes : vignette, nom, taille, quantité, prix."""
    cellule_prix = (f'<td valign="top" align="right" style="padding:12px 0;border-bottom:1px solid {FILET};font-family:{POLICE};font-size:14px;color:{ENCRE};white-space:nowrap;">{{{{ l.prix }}}}</td>'
                    if prix else "")
    return f"""<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:16px;">
{{% for l in params.lignes %}}<tr>
<td valign="top" width="72" style="padding:12px 0;border-bottom:1px solid {FILET};">{{% if l.image %}}<img src="{{{{ l.image }}}}" width="60" height="60" alt="" style="display:block;width:60px;height:60px;object-fit:cover;border:1px solid {FILET};">{{% endif %}}</td>
<td valign="top" style="padding:12px 10px;border-bottom:1px solid {FILET};font-family:{POLICE};font-size:14px;line-height:1.5;color:{ENCRE};"><strong>{{{{ l.nom }}}}</strong><br><span style="color:{GRIS};">Taille {{{{ l.taille }}}} · Quantité {{{{ l.quantite }}}}</span></td>
{cellule_prix}</tr>{{% endfor %}}
</table>"""


def totaux():
    return f"""<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:10px;">
<tr><td style="padding:4px 0;font-family:{POLICE};font-size:14px;color:{GRIS};">Sous-total</td><td align="right" style="padding:4px 0;font-family:{POLICE};font-size:14px;color:{ENCRE};">{{{{ params.sous_total }}}}</td></tr>
<tr><td style="padding:4px 0;font-family:{POLICE};font-size:14px;color:{GRIS};">Livraison</td><td align="right" style="padding:4px 0;font-family:{POLICE};font-size:14px;color:{ENCRE};">{{{{ params.livraison | default:"Offerte" }}}}</td></tr>
<tr><td style="padding:10px 0 0;border-top:1px solid {FILET};font-family:{POLICE};font-size:16px;font-weight:bold;color:{ENCRE};">Total</td><td align="right" style="padding:10px 0 0;border-top:1px solid {FILET};font-family:{POLICE};font-size:16px;font-weight:bold;color:{ENCRE};">{{{{ params.total }}}}</td></tr>
</table>"""


ADRESSE = (f'<p style="margin:0;font-family:{POLICE};font-size:14px;line-height:1.6;color:{ENCRE};">'
           "{{ params.nom }}<br>{{ params.adresse_rue }}<br>"
           "{% if params.adresse_complement %}{{ params.adresse_complement }}<br>{% endif %}"
           "{{ params.code_postal }} {{ params.ville }}</p>")

BONJOUR = "Bonjour {{ params.prenom }},"

MODELES = {
    # id Brevo : (nom, sujet, contenu, aperçu)
    1: ("Confirmation de commande (cliente)",
        "Confirmation de ta commande n° {{ params.numero }}",
        h1("Merci pour ta commande")
        + p(f"{BONJOUR} nous avons bien reçu ta commande et ton paiement. Elle va maintenant être préparée à l'atelier : "
            "tu recevras un mail quand ta pièce sera en cours de création, puis un autre à l'envoi du colis.")
        + infos([("Commande", "n° {{ params.numero }}"), ("Date", "{{ params.date }}"), ("Paiement", "{{ params.paiement }}")])
        + h2("Récapitulatif") + articles() + totaux()
        + h2("Adresse de livraison") + ADRESSE
        + bouton("Suivre ma commande", f"{SITE}/compte")
        + p("Une question sur ta commande ? Réponds simplement à ce mail.", petit=True),
        "Commande n° {{ params.numero }} · {{ params.total }}"),

    2: ("Nouvelle commande (atelier)",
        "Nouvelle commande n° {{ params.numero }} · {{ params.total }}",
        h1("Nouvelle commande n° {{ params.numero }}")
        + infos([("Montant", "{{ params.total }}"), ("Pièces", "{{ params.nb_pieces }}"), ("Paiement", "{{ params.paiement }}"), ("Date", "{{ params.date }}")])
        + h2("Cliente")
        + p("{{ params.nom }}<br><a href=\"mailto:{{ params.email }}\" style=\"color:" + ENCRE + ";\">{{ params.email }}</a>"
            "{% if params.telephone %}<br>{{ params.telephone }}{% endif %}")
        + "{% if params.message %}" + h2("Son message") + p("{{ params.message }}") + "{% endif %}"
        + h2("Articles") + articles() + totaux()
        + h2("Livraison") + ADRESSE
        + bouton("Ouvrir dans le tableau de bord", f"{SITE}/admin")
        + p("Réponds à ce mail pour écrire directement à la cliente.", petit=True),
        "{{ params.nom }} · {{ params.total }}"),

    3: ("Code de vérification (espace client)",
        "Ton code Aubatifé : {{ params.code }}",
        h1("Ton code de vérification")
        + p("Bonjour{% if params.prenom %} {{ params.prenom }}{% endif %}, voici le code pour accéder à ton espace client :")
        + f'<p style="margin:18px 0;font-family:{POLICE};font-size:32px;font-weight:bold;letter-spacing:8px;color:{ENCRE};text-align:center;">{{{{ params.code }}}}</p>'
        + p("Il est valable 10 minutes. Saisis-le sur la page de connexion, puis choisis ton mot de passe.")
        + p("Tu n'as rien demandé ? Ignore ce mail : personne ne peut accéder à ton compte sans ce code.", petit=True),
        "Ton code est valable 10 minutes."),

    4: ("Commande expédiée (cliente)",
        "Ta commande n° {{ params.numero }} a été expédiée",
        h1("Ta commande est en route")
        + p(f"{BONJOUR} ta commande n° {{{{ params.numero }}}} vient d'être remise à {{{{ params.transporteur }}}}."
            "{% if params.date_livraison %} Livraison prévue autour du {{ params.date_livraison }}.{% endif %}")
        + infos([("Transporteur", "{{ params.transporteur }}"), ("Numéro de suivi", "{{ params.numero_suivi }}")])
        + "{% if params.lien_suivi %}" + bouton("Suivre mon colis", "{{ params.lien_suivi }}") + "{% endif %}"
        + h2("Contenu du colis") + articles(prix=False)
        + h2("Adresse de livraison") + ADRESSE
        + p("Un souci avec la livraison ? Réponds à ce mail, je m'en occupe.", petit=True),
        "Numéro de suivi : {{ params.numero_suivi }}"),

    5: ("Bienvenue newsletter (abonné·e)",
        "Bienvenue dans la lettre de l'atelier Aubatifé",
        h1("Bienvenue{% if params.prenom %} {{ params.prenom }}{% endif %}")
        + p("Merci de suivre Aubatifé. Une fois par mois, tu recevras des nouvelles de l'atelier, où chaque pièce est cousue main, "
            "à la commande, pour les enfants de 3 mois à 6 ans :")
        + p("· les nouvelles couleurs et collections, en avant-première<br>· les ventes privées réservées aux abonné·es<br>· les coulisses de l'atelier")
        + bouton("Découvrir la boutique", f"{SITE}/boutique")
        + p("Tu reçois ce mail car ton adresse a été inscrite sur aubatife.fr. Ce n'était pas toi ? Réponds « stop » à ce mail. "
            "Chaque lettre contient aussi un lien de désinscription.", petit=True),
        "Les nouveautés de l'atelier, une fois par mois."),

    "preparation": ("Commande en cours de création (cliente)",
        "Ta commande n° {{ params.numero }} est en cours de création",
        h1("Ta pièce est en cours de création")
        + p(f"{BONJOUR} bonne nouvelle : la fabrication de ta commande n° {{{{ params.numero }}}} a commencé à l'atelier. "
            "Chaque pièce est coupée et cousue à la main, rien que pour toi.")
        + "{% if params.date_expedition %}" + infos([("Expédition prévue", "autour du {{ params.date_expedition }}")]) + "{% endif %}"
        + h2("En préparation") + articles(prix=False)
        + p("Tu recevras un mail avec le numéro de suivi dès que le colis partira.")
        + p("Une question ou une précision à ajouter ? Réponds simplement à ce mail.", petit=True),
        "La fabrication de ta commande a commencé."),

    "avis": ("Avis 5 jours après livraison (cliente)",
        "Ta commande n° {{ params.numero }} te plaît ?",
        h1("Alors, ça te plaît ?")
        + p(f"{BONJOUR} ta commande n° {{{{ params.numero }}}} est arrivée il y a quelques jours. "
            "J'espère que la ou les pièces te plaisent et que la taille convient bien.")
        + articles(prix=False)
        + p("Ton avis m'aide beaucoup : ce qui t'a plu, ce qui pourrait être mieux, une photo portée si tu en as envie. "
            "Il suffit de répondre à ce mail.")
        + bouton("Donner mon avis", f"mailto:{CONTACT}?subject=Mon%20avis%20sur%20la%20commande%20n%C2%B0%20{{{{ params.numero }}}}")
        + p("Un problème de taille ou de couture ? Dis-le moi aussi, on trouvera une solution ensemble.", petit=True),
        "Ton avis sur ta commande n° {{ params.numero }}"),
}

if __name__ == "__main__":
    dossier = os.path.join(ICI, "..", "public", "modeles-mails")
    os.makedirs(dossier, exist_ok=True)
    for cle, (nom, sujet, contenu, apercu) in MODELES.items():
        with open(os.path.join(dossier, f"{cle}.html"), "w", encoding="utf-8") as f:
            f.write(gabarit(contenu, apercu))
        with open(os.path.join(dossier, f"{cle}.sujet.txt"), "w", encoding="utf-8") as f:
            f.write(f"{nom}\n{sujet}\n")
    print("ok", list(MODELES))
