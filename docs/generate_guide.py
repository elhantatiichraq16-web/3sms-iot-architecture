import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from fpdf import FPDF

class GuidePDF(FPDF):
    def header(self):
        self.set_fill_color(99, 102, 241)  # indigo
        self.rect(0, 0, 210, 18, 'F')
        self.set_font('Helvetica', 'B', 12)
        self.set_text_color(255, 255, 255)
        self.set_y(4)
        self.cell(0, 10, 'SmartStock Admin - Guide d\'utilisation', align='C')
        self.set_text_color(0, 0, 0)
        self.ln(14)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f'Page {self.page_no()}', align='C')

    def section_title(self, title):
        self.ln(4)
        self.set_fill_color(238, 242, 255)
        self.set_draw_color(99, 102, 241)
        self.set_font('Helvetica', 'B', 13)
        self.set_text_color(55, 48, 163)
        self.cell(0, 10, title, ln=True, fill=True, border='L')
        self.set_text_color(0, 0, 0)
        self.ln(2)

    def subsection(self, title):
        self.set_font('Helvetica', 'B', 11)
        self.set_text_color(30, 30, 30)
        self.cell(0, 8, title, ln=True)
        self.set_text_color(0, 0, 0)

    def body_text(self, text):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(50, 50, 50)
        self.multi_cell(0, 6, text)
        self.ln(1)

    def bullet(self, text):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(50, 50, 50)
        self.set_x(15)
        self.cell(6, 6, chr(149))
        self.multi_cell(0, 6, text)

    def table_row(self, col1, col2, header=False, fill=False):
        if header:
            self.set_fill_color(99, 102, 241)
            self.set_text_color(255, 255, 255)
            self.set_font('Helvetica', 'B', 10)
        else:
            self.set_font('Helvetica', '', 10)
            self.set_text_color(50, 50, 50)
            if fill:
                self.set_fill_color(245, 247, 255)
            else:
                self.set_fill_color(255, 255, 255)
        self.cell(70, 8, col1, border=1, fill=True)
        self.cell(0, 8, col2, border=1, fill=True, ln=True)
        self.set_text_color(0, 0, 0)

    def code_block(self, code):
        self.set_fill_color(30, 41, 59)
        self.set_text_color(148, 163, 184)
        self.set_font('Courier', '', 9)
        self.multi_cell(0, 6, code, fill=True, border=0)
        self.set_text_color(0, 0, 0)
        self.ln(2)

    def badge(self, text, r, g, b):
        self.set_fill_color(r, g, b)
        self.set_text_color(255, 255, 255)
        self.set_font('Helvetica', 'B', 9)
        w = self.get_string_width(text) + 6
        self.cell(w, 6, text, fill=True, ln=False)
        self.set_text_color(0, 0, 0)

pdf = GuidePDF()
pdf.set_auto_page_break(auto=True, margin=20)
pdf.add_page()

# ── PAGE 1: Intro + Demarrer ──────────────────────────────────────────
pdf.set_font('Helvetica', 'B', 22)
pdf.set_text_color(15, 23, 42)
pdf.ln(4)
pdf.cell(0, 12, 'Guide d\'utilisation', ln=True, align='C')
pdf.set_font('Helvetica', '', 12)
pdf.set_text_color(100, 116, 139)
pdf.cell(0, 8, 'SmartStock Admin  |  Systeme de gestion de stock & IoT', ln=True, align='C')
pdf.ln(6)
pdf.set_draw_color(99, 102, 241)
pdf.set_line_width(0.8)
pdf.line(15, pdf.get_y(), 195, pdf.get_y())
pdf.ln(8)

# Demarrer
pdf.section_title('  Demarrer le dashboard')
pdf.body_text('Ouvre un terminal dans le dossier du projet et execute :')
pdf.code_block('  npx serve dashboard -p 5500')
pdf.body_text('Puis ouvre dans ton navigateur :  http://localhost:5500')
pdf.ln(2)

# Navigation
pdf.section_title('  Navigation')
pdf.body_text('La barre laterale gauche contient les 6 sections du site :')

sections = [
    ('Dashboard',     'Vue d\'ensemble : KPIs, stock, IoT, alertes en temps reel'),
    ('Produits',      'Gestion complete : ajouter, modifier, supprimer les produits'),
    ('Commandes',     'Historique des commandes et mise a jour des statuts'),
    ('Capteurs IoT',  'Donnees ESP32 en temps reel : temperature, humidite, pression'),
    ('Alertes',       'Liste de toutes les alertes avec bouton de resolution'),
    ('Parametres',    'Configuration des seuils d\'alerte par produit'),
]
pdf.table_row('Section', 'Description', header=True)
for i, (s, d) in enumerate(sections):
    pdf.table_row(s, d, fill=(i % 2 == 0))
pdf.ln(4)

# ── PAGE 2: Dashboard ─────────────────────────────────────────────────
pdf.section_title('  Dashboard - Vue d\'ensemble')
pdf.body_text('La page principale se rafraichit automatiquement toutes les 15 secondes.')
pdf.ln(2)
pdf.subsection('Cartes KPI')
kpis = [
    ('Produits en alerte',    'Nombre de produits dont le stock est inferieur ou egal au seuil'),
    ('Commandes en attente',  'Nombre de commandes ayant le statut "en attente"'),
    ('Temperature entrepot',  'Derniere mesure de temperature recue du capteur ESP32'),
    ('Humidite entrepot',     'Derniere mesure d\'humidite recue du capteur ESP32'),
]
pdf.table_row('Carte', 'Ce qu\'elle affiche', header=True)
for i, (k, v) in enumerate(kpis):
    pdf.table_row(k, v, fill=(i % 2 == 0))
pdf.ln(4)

pdf.subsection('Indicateur systeme (haut droite)')
pdf.bullet('Vert "Systeme OK" : temperature 15-25 degC et humidite 30-60%')
pdf.bullet('Rouge "ALERTE ACTIVE" : un seuil IoT est depasse')
pdf.ln(4)

pdf.subsection('Indicateurs de statut stock')
pdf.set_x(15)
pdf.badge('  OK  ', 16, 185, 129)
pdf.set_font('Helvetica', '', 10)
pdf.set_x(pdf.get_x() + 4)
pdf.cell(0, 6, 'Stock superieur a 1.5 fois le seuil  ->  pas d\'action requise', ln=True)

pdf.set_x(15)
pdf.badge('Attention', 245, 158, 11)
pdf.set_font('Helvetica', '', 10)
pdf.set_x(pdf.get_x() + 4)
pdf.cell(0, 6, 'Stock entre 1x et 1.5x le seuil  ->  anticiper une commande', ln=True)

pdf.set_x(15)
pdf.badge(' Critique ', 239, 68, 68)
pdf.set_font('Helvetica', '', 10)
pdf.set_x(pdf.get_x() + 4)
pdf.cell(0, 6, 'Stock inferieur ou egal au seuil  ->  commande urgente', ln=True)
pdf.ln(6)

# ── Produits ──────────────────────────────────────────────────────────
pdf.section_title('  Produits - Gestion du stock')

pdf.subsection('Ajouter un nouveau produit')
steps = ['Cliquer le bouton "+ Ajouter un produit" (haut droite)',
         'Remplir le formulaire : Nom (*), Reference, Categorie, Unite',
         'Saisir le Stock actuel, le Seuil critique et les Ventes/jour',
         'Cliquer "Enregistrer" pour sauvegarder dans Supabase']
for i, s in enumerate(steps, 1):
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_x(15)
    pdf.cell(8, 6, f'{i}.')
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 6, s, ln=True)
pdf.ln(3)

pdf.subsection('Modifier un produit')
pdf.bullet('Cliquer l\'icone crayon (edit) sur la ligne du produit')
pdf.bullet('Modifier les champs souhaites dans le formulaire')
pdf.bullet('Cliquer "Enregistrer" pour appliquer les modifications')
pdf.ln(3)

pdf.subsection('Supprimer un produit')
pdf.bullet('Cliquer l\'icone corbeille (delete) sur la ligne')
pdf.bullet('Confirmer la suppression dans la boite de dialogue')
pdf.set_font('Helvetica', 'I', 9)
pdf.set_text_color(200, 50, 50)
pdf.set_x(15)
pdf.cell(0, 6, 'Attention : cette action est irreversible.', ln=True)
pdf.set_text_color(0, 0, 0)
pdf.ln(3)

pdf.subsection('Champs du formulaire produit')
champs = [
    ('Nom', 'Obligatoire. Nom du produit tel qu\'il apparait dans le tableau.'),
    ('Reference', 'Code interne (ex: BAT-12V-001). Optionnel mais recommande.'),
    ('Categorie', 'Famille du produit (Electronique, Chimique, Peinture...).'),
    ('Unite', 'Unite de mesure affichee (unite, litre, kg...).'),
    ('Stock actuel', 'Quantite actuellement disponible en stock.'),
    ('Seuil critique', 'Valeur en dessous de laquelle une alerte est generee.'),
    ('Ventes / jour', 'Consommation moyenne quotidienne. Calcule les jours restants.'),
]
pdf.table_row('Champ', 'Description', header=True)
for i, (c, d) in enumerate(champs):
    pdf.table_row(c, d, fill=(i % 2 == 0))
pdf.ln(4)

# ── PAGE 3: Commandes + IoT ───────────────────────────────────────────
pdf.section_title('  Commandes')

pdf.subsection('Creer une nouvelle commande')
for i, s in enumerate(['Cliquer "+ Nouvelle commande"',
                        'Choisir le produit concerne dans la liste',
                        'Saisir la quantite commandee et le nom du fournisseur',
                        'Cliquer "Enregistrer" - la commande est creee en statut "En attente"'], 1):
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_x(15)
    pdf.cell(8, 6, f'{i}.')
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 6, s, ln=True)
pdf.ln(3)

pdf.subsection('Cycle de vie d\'une commande')
statuts = [
    ('En attente', 'Commande creee, en cours de traitement'),
    ('Validee',    'Commande confirmee par le fournisseur'),
    ('Livree',     'Produits recus en stock'),
    ('Annulee',    'Commande annulee'),
]
pdf.table_row('Statut', 'Signification', header=True)
for i, (s, d) in enumerate(statuts):
    pdf.table_row(s, d, fill=(i % 2 == 0))
pdf.body_text('\nModification du statut : utiliser le menu deroulant directement dans le tableau.')
pdf.ln(4)

pdf.section_title('  Capteurs IoT')
pdf.body_text('Cette page affiche les donnees envoyees par l\'ESP32 (capteurs DHT22 + BMP280).')
pdf.body_text('Rafraichissement automatique toutes les 15 secondes.')
pdf.ln(2)

pdf.subsection('Les 3 statistiques du haut')
pdf.bullet('Temperature actuelle (en degres Celsius)')
pdf.bullet('Humidite actuelle (en pourcentage)')
pdf.bullet('Pression atmospherique actuelle (en hPa)')
pdf.ln(2)

pdf.subsection('Graphique historique')
pdf.bullet('Courbe de temperature (rouge) et humidite (bleu)')
pdf.bullet('Affiche les 50 dernieres mesures recues')
pdf.bullet('Se met a jour automatiquement sans recharger la page')
pdf.ln(2)

pdf.subsection('Tableau des dernieres mesures')
pdf.bullet('Affiche les 20 mesures les plus recentes')
pdf.bullet('Chaque ligne indique : date/heure, temperature, humidite, pression, statut')
pdf.bullet('Statut "Normal" ou "Alerte" selon les seuils definis')
pdf.ln(2)

pdf.set_fill_color(255, 251, 235)
pdf.set_draw_color(245, 158, 11)
pdf.set_line_width(0.4)
pdf.set_font('Helvetica', 'B', 10)
pdf.set_text_color(146, 64, 14)
pdf.multi_cell(0, 6, '  Si aucune donnee n\'apparait : l\'ESP32 n\'est pas encore connecte au WiFi.\n  Une fois branche et connecte, il envoie des mesures automatiquement toutes les 10 secondes.', border=1, fill=True)
pdf.set_text_color(0, 0, 0)
pdf.ln(4)

# ── Alertes + Parametres ──────────────────────────────────────────────
pdf.section_title('  Alertes')
pdf.body_text('Centralise toutes les alertes generees par le systeme (stock et IoT).')
pdf.ln(2)

pdf.subsection('Types d\'alertes')
types = [
    ('stock',           'Stock d\'un produit inferieur ou egal a son seuil critique'),
    ('iot_temperature', 'Temperature de l\'entrepot hors plage (< 15 degC ou > 25 degC)'),
    ('iot_humidite',    'Humidite de l\'entrepot hors plage (< 30% ou > 60%)'),
]
pdf.table_row('Type', 'Declencheur', header=True)
for i, (t, d) in enumerate(types):
    pdf.table_row(t, d, fill=(i % 2 == 0))
pdf.ln(3)

pdf.subsection('Resoudre une alerte')
pdf.bullet('Cliquer le bouton "Resoudre" sur la ligne de l\'alerte concernee')
pdf.bullet('L\'alerte passe au statut "Resolue" et le badge rouge du menu diminue')
pdf.bullet('Les alertes resolues restent visibles dans la liste (historique)')
pdf.ln(4)

pdf.section_title('  Parametres')

pdf.subsection('Modifier les seuils de stock')
for i, s in enumerate(['Aller dans la page "Parametres"',
                        'Modifier la valeur dans le champ a droite de chaque produit',
                        'Cliquer "Enregistrer les seuils" pour appliquer',
                        'Le dashboard recalcule immediatement les statuts'], 1):
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_x(15)
    pdf.cell(8, 6, f'{i}.')
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 6, s, ln=True)
pdf.ln(3)

pdf.subsection('Seuils IoT (reference)')
seuils = [
    ('Temperature max', '25 degC', 'Alerte si la temperature depasse cette valeur'),
    ('Temperature min', '15 degC', 'Alerte si la temperature est inferieure a cette valeur'),
    ('Humidite max',    '60 %',    'Alerte si l\'humidite depasse cette valeur'),
    ('Humidite min',    '30 %',    'Alerte si l\'humidite est inferieure a cette valeur'),
]
pdf.set_fill_color(99, 102, 241)
pdf.set_text_color(255, 255, 255)
pdf.set_font('Helvetica', 'B', 10)
pdf.cell(65, 8, 'Parametre', border=1, fill=True)
pdf.cell(30, 8, 'Valeur', border=1, fill=True)
pdf.cell(0, 8, 'Description', border=1, fill=True, ln=True)
pdf.set_text_color(50, 50, 50)
for i, (p, v, d) in enumerate(seuils):
    pdf.set_font('Helvetica', '', 10)
    if i % 2 == 0:
        pdf.set_fill_color(245, 247, 255)
    else:
        pdf.set_fill_color(255, 255, 255)
    pdf.cell(65, 8, p, border=1, fill=True)
    pdf.cell(30, 8, v, border=1, fill=True)
    pdf.cell(0, 8, d, border=1, fill=True, ln=True)
pdf.set_text_color(0, 0, 0)
pdf.ln(4)

# ── URLs ──────────────────────────────────────────────────────────────
pdf.section_title('  URLs et acces')
urls = [
    ('Dashboard Admin',  'http://localhost:5500'),
    ('Supabase DB',      'supabase.com/dashboard/project/gaohrhmvmggnqvjzfble'),
    ('Fusion AI',        'fusion-ai.medifus.dev'),
]
pdf.table_row('Service', 'URL', header=True)
for i, (s, u) in enumerate(urls):
    pdf.table_row(s, u, fill=(i % 2 == 0))

output_path = r'C:\Users\LENOVO\Desktop\proj\docs\guide_utilisation.pdf'
pdf.output(output_path)
print(f'PDF genere : {output_path}')
