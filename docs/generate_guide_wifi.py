import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from fpdf import FPDF

class PDF(FPDF):
    def header(self):
        self.set_fill_color(15, 23, 42)
        self.rect(0, 0, 210, 18, 'F')
        self.set_font('Helvetica', 'B', 11)
        self.set_text_color(255, 255, 255)
        self.set_y(4)
        self.cell(0, 10, 'SmartStock - Configuration WiFi & Multi-Board ESP32', align='C')
        self.set_text_color(0, 0, 0)
        self.ln(14)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f'Page {self.page_no()}', align='C')

    def section(self, title, color=(99, 102, 241)):
        self.ln(5)
        self.set_fill_color(*color)
        self.set_font('Helvetica', 'B', 12)
        self.set_text_color(255, 255, 255)
        self.cell(0, 10, '  ' + title, ln=True, fill=True)
        self.set_text_color(0, 0, 0)
        self.ln(3)

    def sub(self, title):
        self.set_font('Helvetica', 'B', 11)
        self.set_text_color(30, 30, 30)
        self.cell(0, 8, title, ln=True)
        self.set_text_color(0, 0, 0)

    def body(self, text):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(50, 50, 50)
        self.multi_cell(0, 6, text)
        self.ln(1)

    def bullet(self, text, indent=15):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(50, 50, 50)
        self.set_x(indent)
        self.cell(6, 6, chr(149))
        self.multi_cell(0, 6, text)

    def step(self, num, text):
        self.set_x(15)
        self.set_fill_color(99, 102, 241)
        self.set_text_color(255, 255, 255)
        self.set_font('Helvetica', 'B', 10)
        self.cell(8, 7, str(num), fill=True, align='C')
        self.set_text_color(40, 40, 40)
        self.set_font('Helvetica', '', 10)
        self.cell(0, 7, '  ' + text, ln=True)

    def code(self, text):
        self.set_fill_color(30, 41, 59)
        self.set_text_color(148, 210, 180)
        self.set_font('Courier', '', 9)
        self.multi_cell(0, 6, text, fill=True)
        self.set_text_color(0, 0, 0)
        self.ln(2)

    def info_box(self, text, r=255, g=251, b=235, br=245, bg=158, bb=11):
        self.set_fill_color(r, g, b)
        self.set_draw_color(br, bg, bb)
        self.set_line_width(0.5)
        self.set_font('Helvetica', '', 10)
        self.set_text_color(92, 64, 14)
        self.multi_cell(0, 7, text, border=1, fill=True)
        self.set_text_color(0, 0, 0)
        self.set_draw_color(0, 0, 0)
        self.ln(2)

    def success_box(self, text):
        self.set_fill_color(209, 250, 229)
        self.set_draw_color(16, 185, 129)
        self.set_line_width(0.5)
        self.set_font('Helvetica', '', 10)
        self.set_text_color(6, 95, 70)
        self.multi_cell(0, 7, text, border=1, fill=True)
        self.set_text_color(0, 0, 0)
        self.set_draw_color(0, 0, 0)
        self.ln(2)

    def table_header(self, cols):
        self.set_fill_color(15, 23, 42)
        self.set_text_color(255, 255, 255)
        self.set_font('Helvetica', 'B', 10)
        widths = [50, 60, 75]
        for i, col in enumerate(cols):
            self.cell(widths[i], 8, col, border=1, fill=True)
        self.ln()
        self.set_text_color(0, 0, 0)
        return widths

    def table_row(self, cols, widths, fill=False):
        self.set_fill_color(245, 247, 255) if fill else self.set_fill_color(255, 255, 255)
        self.set_font('Helvetica', '', 10)
        self.set_text_color(50, 50, 50)
        for i, col in enumerate(cols):
            self.cell(widths[i], 7, col, border=1, fill=True)
        self.ln()
        self.set_text_color(0, 0, 0)

pdf = PDF()
pdf.set_auto_page_break(auto=True, margin=20)
pdf.add_page()

# ── Titre ──────────────────────────────────────────────────────────────
pdf.set_font('Helvetica', 'B', 20)
pdf.set_text_color(15, 23, 42)
pdf.ln(4)
pdf.cell(0, 12, 'Configuration WiFi & 3 Boards ESP32', ln=True, align='C')
pdf.set_font('Helvetica', '', 11)
pdf.set_text_color(100, 116, 139)
pdf.cell(0, 7, 'SmartStock - Guide technique WiFiManager', ln=True, align='C')
pdf.ln(4)
pdf.set_draw_color(99, 102, 241)
pdf.set_line_width(1)
pdf.line(15, pdf.get_y(), 195, pdf.get_y())
pdf.ln(6)

# ── Principe ───────────────────────────────────────────────────────────
pdf.section('Principe - Pourquoi WiFiManager ?')
pdf.body('Sans WiFiManager : le mot de passe WiFi est ecrit dans le code. Si tu changes de reseau, tu dois recompiler et reflasher chaque board.')
pdf.body('Avec WiFiManager : le board se configure via une page web sur ton telephone. Les credentials sont sauvegardes dans la memoire flash du ESP32. Aucun recompilement necessite.')
pdf.ln(2)
pdf.success_box('  Avantage : un seul firmware pour les 3 boards.\n  Chaque board retient son WiFi meme apres une coupure de courant.')

# ── Flux ───────────────────────────────────────────────────────────────
pdf.section('Flux de connexion WiFi', color=(16, 185, 129))

pdf.set_fill_color(240, 253, 244)
pdf.set_draw_color(16, 185, 129)
pdf.set_line_width(0.4)
pdf.set_font('Helvetica', 'B', 10)
pdf.set_text_color(6, 95, 70)

steps_flow = [
    ('1er demarrage', 'Board cree un hotspot : "SmartStock-Board-1" (mdp: smartstock)'),
    ('Connexion', 'Connecte ton telephone au hotspot SmartStock-Board-1'),
    ('Page web', 'Une page de configuration s\'ouvre automatiquement'),
    ('Saisie', 'Entre le nom de ton WiFi et le mot de passe'),
    ('Sauvegarde', 'Le board sauvegarde les credentials dans sa memoire flash'),
    ('Connexion', 'Le board redemarre et se connecte a ton WiFi'),
    ('Demarrages suivants', 'Connexion automatique - plus de configuration necessaire'),
]

for i, (titre, desc) in enumerate(steps_flow):
    pdf.set_fill_color(240, 253, 244) if i % 2 == 0 else pdf.set_fill_color(255, 255, 255)
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_text_color(6, 95, 70)
    pdf.cell(45, 8, titre, border=1, fill=True)
    pdf.set_font('Helvetica', '', 10)
    pdf.set_text_color(50, 50, 50)
    pdf.cell(0, 8, desc, border=1, fill=True, ln=True)

pdf.set_text_color(0, 0, 0)
pdf.set_draw_color(0, 0, 0)
pdf.ln(4)

# ── 3 boards ───────────────────────────────────────────────────────────
pdf.section('Configuration des 3 boards', color=(99, 102, 241))
pdf.body('Chaque board a un identifiant unique (BOARD_ID). Il suffit de changer UNE seule ligne avant de flasher.')
pdf.ln(2)
pdf.sub('La ligne a modifier dans main.ino :')
pdf.code('  #define BOARD_ID  1   // <- Changer en 1, 2 ou 3')
pdf.ln(2)

widths = pdf.table_header(['Board', 'Ligne de code', 'Nom du hotspot WiFi'])
boards = [
    ('Board 1', '#define BOARD_ID  1', 'SmartStock-Board-1'),
    ('Board 2', '#define BOARD_ID  2', 'SmartStock-Board-2'),
    ('Board 3', '#define BOARD_ID  3', 'SmartStock-Board-3'),
]
for i, row in enumerate(boards):
    pdf.table_row(row, widths, fill=(i % 2 == 0))
pdf.ln(4)

pdf.info_box('  Important : changer le BOARD_ID avant de flasher chaque board.\n  Apres avoir change le numero, flasher le board, puis passer au suivant.')

# ── Etapes ─────────────────────────────────────────────────────────────
pdf.section('Etapes pour flasher et configurer les 3 boards')

pdf.sub('Pour chaque board (repeter 3 fois) :')
pdf.ln(2)

etapes = [
    'Ouvrir main.ino dans VS Code + PlatformIO',
    'Changer le BOARD_ID (1, 2 ou 3)',
    'Connecter le board ESP32 en USB',
    'Cliquer le bouton Upload dans PlatformIO',
    'Debrancher le board et le mettre sous tension',
    'Sur ton telephone : aller dans les reseaux WiFi',
    'Connecter au hotspot "SmartStock-Board-X" (mdp: smartstock)',
    'La page de configuration s\'ouvre automatiquement',
    'Cliquer "Configure WiFi" -> choisir ton reseau -> entrer le mot de passe',
    'Cliquer "Save" - le board se reconnecte a ton WiFi',
    'Verifier dans le dashboard que les mesures arrivent',
]

for i, e in enumerate(etapes, 1):
    pdf.step(i, e)

pdf.ln(4)

# ── Reset WiFi ─────────────────────────────────────────────────────────
pdf.section('Reinitialiser le WiFi d\'un board', color=(239, 68, 68))
pdf.body('Si tu changes de reseau WiFi ou si tu veux reconfigurer un board :')
pdf.ln(2)

pdf.sub('Methode 1 - Bouton physique (GPIO 19) :')
pdf.bullet('Appuyer et maintenir le bouton sur GPIO 19 pendant 3 secondes')
pdf.bullet('3 bips sonores confirment le reset')
pdf.bullet('Le board redemarre en mode hotspot pour reconfiguration')
pdf.ln(2)

pdf.sub('Methode 2 - Via le code :')
pdf.code('  wifiManager.resetSettings();  // Efface le WiFi sauvegarde\n  ESP.restart();                // Redemarrage')
pdf.ln(2)

# ── Pins ───────────────────────────────────────────────────────────────
pdf.section('Schema des connexions (identique pour les 3 boards)', color=(59, 130, 246))

widths2 = [0, 0, 0]
pdf.set_fill_color(15, 23, 42)
pdf.set_text_color(255, 255, 255)
pdf.set_font('Helvetica', 'B', 10)
w = [40, 40, 105]
pdf.cell(w[0], 8, 'Composant', border=1, fill=True)
pdf.cell(w[1], 8, 'PIN ESP32', border=1, fill=True)
pdf.cell(w[2], 8, 'Role', border=1, fill=True, ln=True)
pdf.set_text_color(0, 0, 0)

pins = [
    ('DHT22',        'GPIO 4',  'Capteur temperature et humidite'),
    ('BMP280 SDA',   'GPIO 21', 'Capteur pression (bus I2C - donnees)'),
    ('BMP280 SCL',   'GPIO 22', 'Capteur pression (bus I2C - horloge)'),
    ('LED rouge',    'GPIO 2',  'Alerte visuelle (LED integree)'),
    ('Buzzer',       'GPIO 15', 'Alerte sonore'),
    ('Btn reset',    'GPIO 18', 'Appui court : eteindre l\'alarme'),
    ('Btn config',   'GPIO 19', 'Appui long 3s : reset WiFi'),
]
for i, (comp, pin, role) in enumerate(pins):
    pdf.set_fill_color(245, 247, 255) if i % 2 == 0 else pdf.set_fill_color(255, 255, 255)
    pdf.set_font('Helvetica', '', 10)
    pdf.set_text_color(50, 50, 50)
    pdf.cell(w[0], 7, comp, border=1, fill=True)
    pdf.cell(w[1], 7, pin,  border=1, fill=True)
    pdf.cell(w[2], 7, role, border=1, fill=True, ln=True)
pdf.set_text_color(0, 0, 0)
pdf.ln(4)

# ── Supabase ───────────────────────────────────────────────────────────
pdf.section('Verification des donnees dans Supabase', color=(16, 185, 129))
pdf.body('Les 3 boards envoient leurs mesures dans la meme table "mesures_iot".\nChaque ligne contient un champ "board_id" pour identifier quel board a envoye la mesure.')
pdf.ln(2)
pdf.sub('SQL a executer dans l\'editeur Supabase (une seule fois) :')
pdf.code('  -- Ajouter le champ board_id\n  ALTER TABLE mesures_iot\n  ADD COLUMN IF NOT EXISTS board_id INTEGER DEFAULT 1;')
pdf.ln(2)
pdf.sub('Verifier les donnees :')
pdf.code('  -- Voir les mesures par board\n  SELECT board_id, temperature, humidite, created_at\n  FROM mesures_iot\n  ORDER BY created_at DESC\n  LIMIT 30;')
pdf.ln(2)
pdf.success_box('  Si les 3 boards sont bien configures, tu verras des lignes avec board_id = 1, 2 et 3\n  dans la table mesures_iot de Supabase.')

# ── Depannage ──────────────────────────────────────────────────────────
pdf.section('Depannage', color=(245, 158, 11))

problemes = [
    ('Le hotspot n\'apparait pas', 'Verifier que le board est bien alimente (LED doit clignoter). Attendre 10 secondes apres le demarrage.'),
    ('La page web ne s\'ouvre pas', 'Naviguer manuellement vers 192.168.4.1 dans le navigateur de ton telephone.'),
    ('Le board ne se connecte pas au WiFi', 'Verifier le mot de passe. Le board reessaye automatiquement. Si echec apres 2 min, il recree le hotspot.'),
    ('Aucune donnee dans Supabase', 'Verifier dans le Serial Monitor (115200 baud) les messages [HTTP]. Verifier l\'URL Supabase et la cle API.'),
    ('Board 2 ou 3 non visible', 'Chaque board a un BOARD_ID different. Verifier que le bon numero a ete flash avant upload.'),
]

for i, (prob, sol) in enumerate(problemes):
    pdf.set_left_margin(15)
    pdf.set_x(15)
    pdf.set_fill_color(255, 251, 235) if i % 2 == 0 else pdf.set_fill_color(255, 255, 255)
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_text_color(146, 64, 14)
    pdf.cell(0, 7, 'Pb : ' + prob, border=1, fill=True, ln=True)
    pdf.set_x(15)
    pdf.set_font('Helvetica', '', 10)
    pdf.set_text_color(50, 50, 50)
    pdf.set_fill_color(255, 255, 255)
    pdf.multi_cell(0, 7, '-> ' + sol, border=1, fill=True)
    pdf.ln(2)
pdf.set_draw_color(0, 0, 0)
pdf.set_text_color(0, 0, 0)

output_path = r'C:\Users\LENOVO\Desktop\proj\docs\guide_wifi_multiboard.pdf'
pdf.output(output_path)
print(f'PDF genere : {output_path}')
