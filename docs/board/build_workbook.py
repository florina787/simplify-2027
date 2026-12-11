"""Build the working-session workbook (Excel) from the repository's own outputs.

Usage (from the repository root):  python docs/board/build_workbook.py
Reads outputs/fact_base.csv, outputs/assumption_register.csv, outputs/calibration_table.csv and
outputs/strategy_reconciliation.csv. Session numbers (new-information drills, OC answers) were produced
by the tool on 10 Dec 2026; they are typed in below and labelled with where they came from.
"""
from pathlib import Path

import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs' / 'board' / 'Simplify2027_Session_Workbook.xlsx'
APP = 'http://localhost:8027'

NAVY, GOLD = '1F3864', 'B8860B'
F = 'Arial'
HEAD = Font(name=F, bold=True, color='FFFFFF', size=10)
HEAD_FILL = PatternFill('solid', fgColor=NAVY)
BODY = Font(name=F, size=10)
BOLD = Font(name=F, size=10, bold=True)
INPUT = Font(name=F, size=10, color='0000FF')
LINK = Font(name=F, size=10, color='008000')
TITLE = Font(name=F, size=16, bold=True, color=NAVY)
SUB = Font(name=F, size=10, italic=True, color='595959')
SAY_FILL = PatternFill('solid', fgColor='FFF4D6')
KEY_FILL = PatternFill('solid', fgColor='FFFF00')
OK_FILL = PatternFill('solid', fgColor='E2EFDA')
BAD_FILL = PatternFill('solid', fgColor='FCE4D6')
THIN = Side(style='thin', color='BFBFBF')
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')

wb = Workbook()


def sheet(name, title, subtitle, first=False):
    ws = wb.active if first else wb.create_sheet()
    ws.title = name
    ws['A1'] = title
    ws['A1'].font = TITLE
    ws['A2'] = subtitle
    ws['A2'].font = SUB
    ws.sheet_view.showGridLines = False
    return ws


def table(ws, row, head, rows, widths=None, fonts=None):
    """Write a header + rows starting at `row`; return the first and last data row."""
    for j, h in enumerate(head, 1):
        c = ws.cell(row, j, h)
        c.font, c.fill, c.alignment, c.border = HEAD, HEAD_FILL, WRAP, BOX
    for i, r in enumerate(rows, 1):
        for j, v in enumerate(r, 1):
            c = ws.cell(row + i, j, v)
            c.font = (fonts or {}).get(j, BODY)
            c.alignment, c.border = WRAP, BOX
    if widths:
        for j, w in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(j)].width = w
    ws.freeze_panes = ws.cell(row + 1, 1)
    return row + 1, row + len(rows)


def note(ws, row, text, fill=None, span=6):
    ws.cell(row, 1, text).font = BODY
    ws.cell(row, 1).alignment = WRAP
    if fill:
        ws.cell(row, 1).fill = fill
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=span)
    ws.row_dimensions[row].height = max(15, 15 * (len(text) // 120 + 1))


def clean(v):
    return None if pd.isna(v) else v


# ------------------------------------------------------------------ 1 Start here
ws = sheet('Start Here', 'Simplify 2027: working-session workbook',
           'Independent case study prototype · synthetic employees, public information only · not legal advice · numbers as of 10 Dec 2026', first=True)
idx = [
    ('Research Checklist', 'The 9 research items the brief requires: status, answer, fact IDs, what to click, what to say.'),
    ('Fact Base', 'All 36 facts from outputs/fact_base.csv: document, page, period, publication and access date, URL, status.'),
    ('Assumptions', 'All 61 inputs from outputs/assumption_register.csv, with tag counts (formulas).'),
    ('Calibration', 'The 19 calibration targets vs the synthetic bank. Pass/fail is a live formula.'),
    ('Headcount Trend', '8 quarters of headcount (F02) with quarter-on-quarter change and a chart.'),
    ('Segment Expense', 'Noninterest expense by segment, 9M 2026 vs 9M 2025 (F07), with growth formula and a chart.'),
    ('Options', 'The five options from outputs/strategy_reconciliation.csv, plus the price of C vs A (formulas).'),
    ('Option C', 'Mandates M1-M5 and the money for the recommended option.'),
    ('New Info Drills', 'Before/after results of the rehearsed what-ifs and new-information cases.'),
    ('Pushback', 'Each OC member: objection, word-for-word answer, evidence, what to click.'),
    ('Session Plan', 'The 2-hour session: minutes (total is a formula), pages to open, goal, opening line.'),
    ('Deliverables', 'The six deliverables vs the brief. Two need cutting to length.'),
    ('Rehearsal Log', 'Blank log to fill in while you practise (one example row).'),
]
r0, _ = table(ws, 4, ['Sheet', 'What is in it'], idx, [24, 110])
for i, (name, _) in enumerate(idx):
    c = ws.cell(r0 + i, 1)
    c.hyperlink = f"#'{name}'!A1"
    c.font = Font(name=F, size=10, color='0563C1', underline='single')
row = r0 + len(idx) + 1
ws.cell(row, 1, 'Colour legend').font = BOLD
legend = [('Blue text', 'A number typed in from a source document or a tool run (an input).', INPUT, None),
          ('Black text', 'A formula: it recalculates if you change an input.', BODY, None),
          ('Green text', 'A formula that pulls from another sheet.', LINK, None),
          ('Yellow fill', 'A key number you will say out loud in the session.', BODY, KEY_FILL),
          ('Cream fill', 'A "Say:" line: words to use in the room.', BODY, SAY_FILL)]
for i, (a, b, fnt, fill) in enumerate(legend, 1):
    ws.cell(row + i, 1, a).font = fnt
    if fill:
        ws.cell(row + i, 1).fill = fill
    ws.cell(row + i, 2, b).font = BODY
row += len(legend) + 2
note(ws, row, 'Sources: every number comes from the repository outputs (built from a fixed seed: 2027 for the organisation, 7 for Monte Carlo) or from a tool run on 10 Dec 2026, labelled where used. '
     'Rebuild this file with: python docs/board/build_workbook.py', span=2)

# ------------------------------------------------------------------ 2 Research checklist
ws = sheet('Research Checklist', 'The nine research items', 'Say the gap before they find it: items 2, 4 and 8 are only partly found.')
rc = [
    (1, 'Headcount at 30 Sep 2026 and 8-quarter trend', 'Found', '194,369. Down from 217,502 at Q4 2024 (−10.6% in 7 quarters).', 'F01, F02', 'Evidence & Research → Fact base → F01, F02 → click URL',
     'At the end of September the bank had 194,369 employees: quarterly supplement, page 4. At the end of 2024 it was 217,502, so attrition is already doing a lot of the work.'),
    (2, 'US vs non-US; largest non-US populations', 'Partly found', 'About 76% US (10-K). Country split not published; model uses assumption A-GEO-02 (India 16%, Philippines 5%, UK 1.5%).', 'F03, U02, A-GEO-02', 'Evidence → F03, U02; Assumption register → A-GEO-02',
     'Three quarters are in the US; the 10-K says so. The bank does not publish the country split, so I made a labelled assumption you can change.'),
    (3, 'Segments, OC members, owner of each unit', 'Found', 'CBL, CB, CIB, WIM plus Corporate. CEO plus 14 OC members (2 Mar 2026). Each model unit mapped to one owner.', 'F05, F06, U03, A-ORG-01', 'Org Design Studio → units table; Challenge',
     'Every unit in my model has one named owner on the Operating Committee. Unit sizes are not public, so they are a labelled assumption.'),
    (4, 'Workforce composition from EEO-1', 'Partly found', 'Bank EEO-1 PDF returned 404 (9 and 10 Dec 2026); not used. 10-K: 50% women; US 50% white, 49% other, 1% not declared. EEO-1 covers US only, no age, no pay, no contingent workers.', 'U01, F04, F29', 'Evidence → U01, F04, F29; People Impact → adverse-impact screen',
     'I could not open the EEO-1 report itself, so I used the 10-K and labelled it. Even EEO-1 has no age, which is the main legal risk here, so I screen age separately.'),
    (5, 'Median employee pay and how chosen', 'Found', '$82,044 (2025), proxy p.83. Global payroll at 31 Dec 2025, converted to USD, new hires annualised, checked against 4 above and 4 below.', 'F14, F15', 'Evidence → F14, F15; Calibration sheet',
     'The typical employee earns $82,044: the 2026 proxy, page 83, picked from the whole global payroll. I priced every role from it.'),
    (6, 'Expense by segment: growing vs shrinking', 'Found', 'Growing: WIM +10.0%, CIB +7.8%. Flat: CBL +0.9%. Shrinking: CB −4.6%, Corporate −46%.', 'F07, F08, F12', 'Segment Expense sheet; Evidence → F07',
     'Wealth and the investment bank are spending more because they are growing. The flattening should be gentler there, and the unit cut limits do that.'),
    (7, 'Leaders on headcount, efficiency, AI (dated)', 'Found', 'CEO letter Feb 2026 (expense, Home Lending −50%, AI tool access, Fargo). CEO remarks 28 May 2026: "as much through normal attrition as we can ... far from done" (press report).', 'F16–F20', 'Evidence → F16 to F20',
     'The CEO said: do as much through normal attrition as we can, and we are far from done. My plan follows the first. That quote is from a press report, marked secondary.'),
    (8, 'Corporate titles vs managing people', 'Partly found', 'Careers postings returned 404. Case fact sheet: 44% of officers manage people. A title is a grade, not a team.', 'U04 (Given)', 'Copilot: "Is the CFO right about 14,000 VPs?"',
     'A VP title is a grade, not a team. I count managers by direct reports. 25% of VP+ officers is 14,092 roles; 25% of managers is 7,557.'),
    (9, 'Reduction-in-force rules', 'Found (India open)', 'WARN 60 days; CA 60; NY 90; OWBPA 45 + 7 days; four-fifths rule; UK 30/45-day consultation; Philippines 1 month. India statute unresolved.', 'F21–F28, U06', 'People Impact → notice plan, adverse-impact screen; Transformation Roadmap',
     'No US site crosses the federal WARN line. 2,531 people need the older-worker disclosure. Two of nine fairness screens go to counsel. This is the level a lead needs before counsel, not legal advice.'),
]
r0, r1 = table(ws, 4, ['#', 'Research item', 'Status', 'Answer', 'Fact IDs', 'Show it (page → item)', 'Say'], rc, [4, 30, 14, 50, 16, 34, 60])
for r in range(r0, r1 + 1):
    s = ws.cell(r, 3)
    s.fill = OK_FILL if s.value == 'Found' else BAD_FILL
    ws.cell(r, 7).fill = SAY_FILL
row = r1 + 2
ws.cell(row, 2, 'Items found').font = BOLD
ws.cell(row, 3, f'=COUNTIF(C{r0}:C{r1},"Found*")').font = BODY
ws.cell(row + 1, 2, 'Items partly found').font = BOLD
ws.cell(row + 1, 3, f'=COUNTIF(C{r0}:C{r1},"Partly*")').font = BODY

# ------------------------------------------------------------------ 3 Fact base
fb = pd.read_csv(ROOT / 'outputs' / 'fact_base.csv')
ws = sheet('Fact Base', 'Fact base (outputs/fact_base.csv)', 'Each fact: document, page or section, period it describes (as-of), publication date, access date (retrieval_date), URL and status.')
cols = ['fact_id', 'topic', 'claim', 'value', 'units', 'reporting_period', 'supporting_location', 'source_title', 'publisher', 'publication_date', 'retrieval_date', 'status', 'url', 'caveat']
r0, r1 = table(ws, 4, cols, [[clean(v) for v in rec] for rec in fb[cols].itertuples(index=False)],
               [8, 18, 44, 28, 10, 14, 22, 30, 16, 13, 13, 12, 40, 40])
for r in range(r0, r1 + 1):
    st = ws.cell(r, 12)
    st.fill = OK_FILL if st.value == 'VERIFIED' else BAD_FILL
    u = ws.cell(r, 13)
    if isinstance(u.value, str) and u.value.startswith('http'):
        u.hyperlink = u.value
        u.font = Font(name=F, size=10, color='0563C1', underline='single')
ws.auto_filter.ref = f'A4:{get_column_letter(len(cols))}{r1}'
row = r1 + 2
for i, s in enumerate(['VERIFIED', 'SECONDARY', 'UNRESOLVED']):
    ws.cell(row + i, 2, s).font = BOLD
    ws.cell(row + i, 3, f'=COUNTIF(L{r0}:L{r1},B{row + i})').font = BODY
ws.cell(row + 3, 2, 'Total facts').font = BOLD
ws.cell(row + 3, 3, f'=COUNTA(A{r0}:A{r1})').font = BODY
ws.cell(row + 4, 2, 'Brief requires 15+').font = BOLD
ws.cell(row + 4, 3, f'=IF(C{row + 3}>=15,"Meets","Short")').font = BODY

# ------------------------------------------------------------------ 4 Assumptions
ar = pd.read_csv(ROOT / 'outputs' / 'assumption_register.csv')
ws = sheet('Assumptions', 'Assumption register (outputs/assumption_register.csv)', 'Every parameter tagged Researched / Given / Derived / Assumed, with source or rationale and sensitivity. Do not edit here: change inputs in the app (What-if, New Info).')
cols = ['id', 'name', 'value', 'tag', 'source', 'sensitivity', 'unit', 'min', 'max', 'group']
r0, r1 = table(ws, 4, cols, [[clean(v) if not isinstance(v, (dict, list)) else str(v) for v in rec] for rec in ar[cols].itertuples(index=False)],
               [12, 40, 30, 12, 50, 40, 10, 10, 10, 14])
ws.auto_filter.ref = f'A4:J{r1}'
row = r1 + 2
for i, t in enumerate(['Researched', 'Given', 'Derived', 'Assumed']):
    ws.cell(row + i, 2, t).font = BOLD
    ws.cell(row + i, 3, f'=COUNTIF(D{r0}:D{r1},B{row + i})').font = BODY
ws.cell(row + 4, 2, 'Total').font = BOLD
ws.cell(row + 4, 3, f'=SUM(C{row}:C{row + 3})').font = BODY
ws.cell(row + 5, 2, 'Share assumed').font = BOLD
ws.cell(row + 5, 3, f'=IF(C{row + 4}=0,0,C{row + 3}/C{row + 4})').number_format = '0.0%'

# ------------------------------------------------------------------ 5 Calibration
cal = pd.read_csv(ROOT / 'outputs' / 'calibration_table.csv')
ws = sheet('Calibration', 'Calibration: synthetic bank vs every target', 'Within tolerance is a live formula: |simulated − target| ≤ tolerance. Source column says where each target comes from.')
rows = [[m, float(t), float(s), src, float(tol)] for m, t, s, src, tol in cal[['metric', 'target', 'simulated', 'source', 'tolerance']].itertuples(index=False)]
r0, r1 = table(ws, 4, ['Metric', 'Target', 'Simulated', 'Source of target', 'Tolerance', 'Gap', 'Within tolerance'], rows,
               [40, 14, 14, 36, 12, 12, 16], fonts={2: INPUT, 3: INPUT, 5: INPUT})
for r in range(r0, r1 + 1):
    ws.cell(r, 6, f'=ABS(C{r}-B{r})').font = BODY
    ws.cell(r, 7, f'=IF(F{r}<=E{r}+1E-9,"PASS","FAIL")').font = BODY
    fmt = '#,##0' if ws.cell(r, 2).value >= 100 else ('0.0%' if ws.cell(r, 2).value < 1 else '0.00')
    for c in (2, 3, 5, 6):
        ws.cell(r, c).number_format = fmt
    ws.cell(r, 6).border = ws.cell(r, 7).border = BOX
row = r1 + 2
ws.cell(row, 1, 'Targets passed').font = BOLD
ws.cell(row, 2, f'=COUNTIF(G{r0}:G{r1},"PASS")&" of "&COUNTA(A{r0}:A{r1})').font = BODY
ws.cell(row, 2).fill = KEY_FILL
note(ws, row + 2, 'Say: The synthetic bank is checked against 19 targets — headcount, manager share, spans, layers, pay, gender, age and tenure — and all are within tolerance. It is a bank with the same shape, not the real bank.', SAY_FILL, 7)

# ------------------------------------------------------------------ 6 Headcount trend
ws = sheet('Headcount Trend', 'Headcount, Q4 2024 to Q3 2026 (F02)', 'Source: 4Q25 and 3Q26 Quarterly Supplements, page 4 (SEC EDGAR, Form 8-K Exhibit 99.2). Accessed 9 Dec 2026.')
hc = [('Q4-24', 217502), ('Q1-25', 215367), ('Q2-25', 212804), ('Q3-25', 210821), ('Q4-25', 205198), ('Q1-26', 200999), ('Q2-26', 197466), ('Q3-26', 194369)]
r0, r1 = table(ws, 4, ['Quarter end', 'Headcount', 'Change vs prior quarter', '% change', 'Cumulative change since Q4-24'], hc, [14, 14, 22, 12, 28], fonts={2: INPUT})
for r in range(r0, r1 + 1):
    ws.cell(r, 2).number_format = '#,##0'
    if r > r0:
        ws.cell(r, 3, f'=B{r}-B{r - 1}').number_format = '#,##0;(#,##0);-'
        ws.cell(r, 4, f'=IF(B{r - 1}=0,0,B{r}/B{r - 1}-1)').number_format = '0.0%;(0.0%);-'
    ws.cell(r, 5, f'=B{r}-$B${r0}').number_format = '#,##0;(#,##0);-'
    for c in (3, 4, 5):
        ws.cell(r, c).font, ws.cell(r, c).border = BODY, BOX
row = r1 + 2
ws.cell(row, 1, 'Total change').font = BOLD
ws.cell(row, 2, f'=B{r1}-B{r0}').number_format = '#,##0;(#,##0)'
ws.cell(row + 1, 1, 'Total % change').font = BOLD
ws.cell(row + 1, 2, f'=B{r1}/B{r0}-1').number_format = '0.0%;(0.0%)'
ws.cell(row + 1, 2).fill = KEY_FILL
ws.cell(row + 2, 1, 'Average per quarter').font = BOLD
ws.cell(row + 2, 2, f'=(B{r1}-B{r0})/(COUNT(B{r0}:B{r1})-1)').number_format = '#,##0;(#,##0)'
ch = LineChart()
ch.title, ch.y_axis.title, ch.x_axis.title = 'Headcount by quarter', 'Employees', 'Quarter end'
ch.add_data(Reference(ws, min_col=2, min_row=4, max_row=r1), titles_from_data=True)
ch.set_categories(Reference(ws, min_col=1, min_row=r0, max_row=r1))
ch.y_axis.scaling.min = 180000
ch.y_axis.numFmt = '#,##0'
ch.legend = None
ch.roundedCorners = False
ch.title.overlay = False
ch.x_axis.title.overlay = ch.y_axis.title.overlay = False
ch.x_axis.delete = ch.y_axis.delete = False
ch.height, ch.width = 8, 16
ws.add_chart(ch, 'G4')

# ------------------------------------------------------------------ 7 Segment expense
ws = sheet('Segment Expense', 'Noninterest expense by segment, first 9 months ($m) (F07)', 'Source: 3Q26 Quarterly Supplement, page 9. Accessed 9 Dec 2026. Growth is a formula.')
seg = [('Wealth and Investment Management (WIM)', 9708, 8824), ('Corporate and Investment Banking (CIB)', 7643, 7089),
       ('Consumer Banking and Lending (CBL)', 19063, 18897), ('Commercial Banking (CB)', 4420, 4634), ('Corporate', 900, 1672)]
r0, r1 = table(ws, 4, ['Segment', '9M 2026 ($m)', '9M 2025 ($m)', 'Change ($m)', 'Change %', 'Direction'], seg, [40, 14, 14, 14, 12, 14], fonts={2: INPUT, 3: INPUT})
for r in range(r0, r1 + 1):
    ws.cell(r, 4, f'=B{r}-C{r}')
    ws.cell(r, 5, f'=IF(C{r}=0,0,B{r}/C{r}-1)')
    ws.cell(r, 6, f'=IF(E{r}>0.02,"Growing",IF(E{r}<-0.02,"Shrinking","Flat"))')
    for c, fm in ((2, '#,##0'), (3, '#,##0'), (4, '#,##0;(#,##0);-'), (5, '0.0%;(0.0%);-')):
        ws.cell(r, c).number_format = fm
    for c in (4, 5, 6):
        ws.cell(r, c).font, ws.cell(r, c).border = BODY, BOX
t = r1 + 1
ws.cell(t, 1, 'Total').font = BOLD
for c in (2, 3, 4):
    L = get_column_letter(c)
    ws.cell(t, c, f'=SUM({L}{r0}:{L}{r1})').number_format = '#,##0;(#,##0)'
    ws.cell(t, c).font = BOLD
ws.cell(t, 5, f'=B{t}/C{t}-1').number_format = '0.0%;(0.0%)'
note(ws, t + 2, 'Check: total matches the supplement total of $41,734m (2026) and $41,116m (2025). "Flat" = within ±2%, a presentation threshold I chose.', None, 6)
note(ws, t + 3, 'Say: Wealth and the investment bank are spending more because they are growing revenue. Commercial and Corporate are shrinking. The flattening should be gentler where the business is growing.', SAY_FILL, 6)
bc = BarChart()
bc.type = 'bar'
bc.title, bc.x_axis.title, bc.y_axis.title = 'Expense change, 9M 2026 vs 9M 2025', 'Segment', 'Change %'
bc.add_data(Reference(ws, min_col=5, min_row=4, max_row=r1), titles_from_data=True)
bc.set_categories(Reference(ws, min_col=1, min_row=r0, max_row=r1))
bc.y_axis.numFmt = '0%'
bc.legend = None
bc.roundedCorners = False
bc.title.overlay = bc.x_axis.title.overlay = bc.y_axis.title.overlay = False
bc.x_axis.delete = bc.y_axis.delete = False
bc.height, bc.width = 8, 16
ws.add_chart(bc, 'H4')

# ------------------------------------------------------------------ 8 Options
sr = pd.read_csv(ROOT / 'outputs' / 'strategy_reconciliation.csv')
ws = sheet('Options', 'The five options (outputs/strategy_reconciliation.csv)', 'Each column is a full engine run, reconciled independently. Money in $m. The rows below the table are formulas.')
metrics = [
    ('Name', 'name', None), ('M1 layers', 'M1', None), ('M2 min span 6', 'M2', None), ('M3 avg span 8', 'M3', None), ('M4 cost −25%', 'M4', None), ('M5 by 31 Dec 2027', 'M5', None),
    ('Manager cost reduction', 'mgr_cost_reduction_pct', '0.0%'), ('5-year NPV ($m)', 'npv_engine', 'm'), ('NPV P10 ($m)', 'npv_p10', 'm'), ('NPV P90 ($m)', 'npv_p90', 'm'),
    ('One-time cost ($m)', 'one_time', 'm'), ('of which severance ($m)', 'severance', 'm'), ('2027 net ($m)', 'net_2027', 'm'), ('Cash run-rate Dec 2027 ($m/yr)', 'run_rate_cash_dec2027', 'm'),
    ('Payback month', 'payback', None), ('Exits complete', 'exits_complete', None), ('Deadline buffer (weeks)', 'buffer_weeks', '0.0'),
    ('Manager roles displaced', 'displaced', '#,##0'), ('Redeployed', 'redeployed', '#,##0'), ('Exits', 'exits', '#,##0'), ('Involuntary exits', 'involuntary', '#,##0'),
    ('IRM manager cut', 'irm_cut', '0.0%'), ('CIB manager cut', 'cib_cut', '0.0%'),
]
keys = list(sr['key'])
ws.column_dimensions['A'].width = 34
for j, k in enumerate(keys, 2):
    c = ws.cell(4, j, f'Option {k}')
    c.font, c.fill, c.border = HEAD, HEAD_FILL, BOX
    ws.column_dimensions[get_column_letter(j)].width = 18
ws.cell(4, 1, 'Measure').font = HEAD
ws.cell(4, 1).fill = HEAD_FILL
rowmap = {}
for i, (label, col, fm) in enumerate(metrics, 5):
    ws.cell(i, 1, label).font = BOLD
    ws.cell(i, 1).border = BOX
    rowmap[col] = i
    for j, k in enumerate(keys, 2):
        v = sr.loc[sr.key == k, col].iloc[0]
        if fm == 'm':
            v, fmt = round(float(v) / 1e6, 1), '#,##0;(#,##0)'
        else:
            fmt = fm
            v = clean(v)
            if hasattr(v, 'item'):
                v = v.item()
        c = ws.cell(i, j, v)
        c.font, c.border, c.alignment = INPUT, BOX, Alignment(horizontal='center', wrap_text=True)
        if fmt:
            c.number_format = fmt
        if v in ('PASS',):
            c.fill = OK_FILL
        elif v in ('CONDITIONAL', 'FAIL'):
            c.fill = BAD_FILL
cC = get_column_letter(2 + keys.index('C'))
for col in ('npv_engine', 'involuntary'):
    ws.cell(rowmap[col], 2 + keys.index('C')).fill = KEY_FILL
r = 5 + len(metrics) + 1
A, C = get_column_letter(2 + keys.index('A')), cC
calc = [
    ('NPV given up by choosing C over A ($m)', f'={A}{rowmap["npv_engine"]}-{C}{rowmap["npv_engine"]}', '#,##0'),
    ('Involuntary exits avoided by C vs A', f'={A}{rowmap["involuntary"]}-{C}{rowmap["involuntary"]}', '#,##0'),
    ('Price per exit avoided ($m)', f'=IF(B{r + 1}=0,0,B{r}/B{r + 1})', '0.00'),
]
ws.cell(r - 1, 1, 'Price of option C (formulas)').font = Font(name=F, bold=True, color=NAVY, size=11)
for i, (label, f, fm) in enumerate(calc):
    ws.cell(r + i, 1, label).font = BOLD
    ws.cell(r + i, 2, f).number_format = fm
    ws.cell(r + i, 2).font = BODY
    ws.cell(r + i, 2).fill = KEY_FILL
note(ws, r + 4, 'Weighted scores with the default weights (Strategy Frontier page): A 0.667, D 0.639, C 0.465, B 0.431. The score does NOT pick C; the recommendation weights risk and people harm more, and says so openly. Fallback if C is rejected: D with Risk spans up to 10.', BAD_FILL, 6)
note(ws, r + 5, 'Say: Option A is worth about $1.5 billion more over five years. It costs about 2,900 extra involuntary exits and takes nearly half the managers out of Risk and the investment bank. That is about half a million dollars per exit avoided. I think that price is worth paying, but it is your call.', SAY_FILL, 6)
ws.freeze_panes = 'B5'

# ------------------------------------------------------------------ 9 Option C
ws = sheet('Option C', 'Recommended option C: mandates and money', 'Reference scenario as run by the engine (outputs/scenario_results.json, decision memo §1–4).')
man = [('M1', 'No employee below layer 7', 'PASS', 'Deepest layer is 7.'),
       ('M2', 'Every manager has 6+ direct reports', 'CONDITIONAL', '191 of 23,327 managers, in CIB and IRM, need OC-approved exceptions (EX-01, EX-03).'),
       ('M3', 'Average span at least 8', 'PASS', '8.08, up from 6.35.'),
       ('M4', 'People-manager cost down 25%', 'PASS', '25.1%: $1.69bn of $6.75bn.'),
       ('M5', 'Done by 31 Dec 2027', 'CONDITIONAL', 'Last exit 6 Dec 2027: 3.6 weeks of buffer.')]
r0, r1 = table(ws, 4, ['Mandate', 'Requirement', 'Status', 'Evidence'], man, [36, 40, 16, 70])
for r in range(r0, r1 + 1):
    ws.cell(r, 3).fill = OK_FILL if ws.cell(r, 3).value == 'PASS' else BAD_FILL
row = r1 + 1
ws.cell(row, 2, 'Mandates passing outright').font = BOLD
ws.cell(row, 3, f'=COUNTIF(C{r0}:C{r1},"PASS")&" of 5"').font = BODY
row += 2
money = [('One-time cost', 426, '$m', 'What we spend once. Severance $180m of it.'),
         ('Net benefit in 2027', 302, '$m', 'Savings minus cost in the first year.'),
         ('Cash run-rate, Dec 2027', 1130, '$m/yr', 'Money no longer spent, per year.'),
         ('Cost avoidance', 610, '$m/yr', 'Hiring no longer needed. Never added to cash.'),
         ('5-year NPV', 5960, '$m', 'P10–P90 range: $5,280m to $6,180m (Monte Carlo, 600 runs, seed 7).'),
         ('Payback', 'Sep 2027', '', 'When cumulative savings exceed the one-time cost.')]
ws.cell(row, 1, 'Money').font = Font(name=F, bold=True, color=NAVY, size=11)
m0, m1 = table(ws, row + 1, ['Measure', 'Value', 'Unit', 'Plain words'], money, None, fonts={2: INPUT})
for r in range(m0, m1 + 1):
    ws.cell(r, 2).number_format = '#,##0'
    ws.cell(r, 2).fill = KEY_FILL
ws.freeze_panes = None
row = m1 + 2
ppl = [('Manager roles displaced', 6901), ('Redeployed', 3450), ('Exits', 3451), ('of which involuntary', 3261), ('of which voluntary', 190), ('Employees reassigned to a new manager', 52817)]
ws.cell(row, 1, 'People').font = Font(name=F, bold=True, color=NAVY, size=11)
p0, p1 = table(ws, row + 1, ['Measure', 'People'], ppl, None, fonts={2: INPUT})
for r in range(p0, p1 + 1):
    ws.cell(r, 2).number_format = '#,##0'
ws.freeze_panes = None
ws.cell(p1 + 1, 1, 'Check: redeployed + exits = displaced').font = BOLD
ws.cell(p1 + 1, 2, f'=IF(B{p0 + 1}+B{p0 + 2}=B{p0},"Reconciles","CHECK")').font = BODY
ws.cell(p1 + 2, 1, 'Check: involuntary + voluntary = exits').font = BOLD
ws.cell(p1 + 2, 2, f'=IF(B{p0 + 3}+B{p0 + 4}=B{p0 + 2},"Reconciles","CHECK")').font = BODY
ws.cell(p1 + 3, 1, 'Redeployment rate').font = BOLD
ws.cell(p1 + 3, 2, f'=B{p0 + 1}/B{p0}').number_format = '0.0%'
note(ws, p1 + 5, 'The four asks: (1) choose A, C or D; (2) decide exceptions EX-01 (Risk) and EX-03 (CIB); (3) start legal review by 15 Mar 2027; (4) fund a redeployment office for 50% redeployment.', KEY_FILL, 4)

# ------------------------------------------------------------------ 10 New info drills
ws = sheet('New Info Drills', 'New information and what-if drills: real before/after results', 'Produced by the tool on 10 Dec 2026 (New Info page and Decision Copilot), reference option C. Re-run them before the session.')
drills = [
    ('Finance: redeployment was 25%, not 35%', 'New Info: Redeployment rate = 0.25', 'Involuntary exits', 3261, 4895, 'Holds, but people cost rises'),
    ('Finance: redeployment was 25%, not 35%', 'New Info: Redeployment rate = 0.25', 'Cash run-rate ($m/yr)', 1130, 1520, 'Holds'),
    ('Severance 50% richer', 'Copilot: What if severance is 50% higher?', 'One-time cost ($m)', 426, 516, 'Holds'),
    ('Severance 50% richer', 'Copilot: What if severance is 50% higher?', '2027 net ($m)', 302, 212, 'Holds'),
    ('Severance 50% richer', 'Copilot: What if severance is 50% higher?', '5-year NPV ($m)', 5960, 5880, 'Holds'),
    ('Legal needs six more weeks', 'New Info: Implementation delay = 6', '2027 net ($m)', 302, 185, 'REVISIT: M5 no longer met'),
    ('Legal needs six more weeks', 'New Info: Implementation delay = 6', '5-year NPV ($m)', 5960, 5800, 'REVISIT'),
    ('OC wants 30%, not 25%', 'New Info: Manager cost target = 0.30', 'Managers after', 23327, 21021, 'Holds, harder'),
    ('OC wants 30%, not 25%', 'New Info: Manager cost target = 0.30', 'Involuntary exits', 3261, 4340, 'Holds, harder'),
    ('Headcount is now 190,000', 'New Info: Headcount = 190000', 'Involuntary exits', 3261, 3101, 'Holds'),
    ('Redeploy 60%', 'Copilot: What if 60% of displaced managers are redeployed?', 'Exits', 3451, 2764, 'Holds'),
    ('Redeploy 60%', 'Copilot: What if 60% of displaced managers are redeployed?', '2027 net ($m)', 302, 319, 'Holds'),
    ('3-month delay', 'Copilot: What if we delay by 3 months?', 'Deadline buffer (weeks)', 3.6, -20.4, 'REVISIT: M5 missed'),
    ('3-month delay', 'Copilot: What if we delay by 3 months?', '2027 net ($m)', 302, 3, 'REVISIT'),
    ('AI adoption 50%', 'Copilot: What if AI adoption is 50%?', '5-year NPV ($m)', 5960, 7270, 'Upside, not banked'),
    ('AI adoption 50%', 'Copilot: What if AI adoption is 50%?', '2027 net ($m)', 302, 509, 'Upside, not banked'),
]
r0, r1 = table(ws, 4, ['New information', 'How to run it', 'Measure', 'Before', 'After', 'Change', 'Change %', 'Verdict'], [d[:5] + (None, None, d[5]) for d in drills],
               [36, 48, 26, 12, 12, 12, 11, 26], fonts={4: INPUT, 5: INPUT})
for r in range(r0, r1 + 1):
    ws.cell(r, 6, f'=E{r}-D{r}')
    ws.cell(r, 7, f'=IF(D{r}=0,0,E{r}/D{r}-1)')
    for c, fm in ((4, '#,##0.0;(#,##0.0)'), (5, '#,##0.0;(#,##0.0)'), (6, '#,##0.0;(#,##0.0);-'), (7, '0.0%;(0.0%);-')):
        ws.cell(r, c).number_format = fm
    for c in (6, 7):
        ws.cell(r, c).font, ws.cell(r, c).border = BODY, BOX
    if ws.cell(r, 8).value.startswith('REVISIT'):
        ws.cell(r, 8).fill = BAD_FILL
row = r1 + 2
steps = ['Think aloud, five steps every time:', '1. Is it verified? Ask for the source and date.', '2. Which input does it touch? Name the assumption ID.',
         '3. Run it: New Info → type the sentence, pick the input, type the value, click Record and re-run.', '4. Read the mandates table first (did any flip?), then the changed numbers.',
         '5. Say the decision: "the recommendation holds" or "must be revisited", and why.']
for i, s in enumerate(steps):
    ws.cell(row + i, 1, s).font = BOLD if i == 0 else BODY
note(ws, row + 7, 'Tornado (Financial Impact page), swing in 5-year value: AI adoption $1.30bn; discount rate $1.28bn; roles ±20% $0.90bn; manager pay ±10% $0.56bn; 3-month delay −$0.46bn.', None, 8)

# ------------------------------------------------------------------ 11 Pushback
ws = sheet('Pushback', 'Pushback: the OC member who disagrees', 'Pattern: agree with what is true, show the number, then say whether you hold or change your position.')
pb = [
    ('CFO (Santomassimo)', '"Option A is worth $1.5bn more. And the mandate means 14,000 VPs, not 7,000 managers."',
     'You are right that A is worth more: $7.47bn against $5.96bn. The difference is about 2,900 extra involuntary exits and nearly half the managers out of Risk and the investment bank. 25% of VP+ officers is 14,092, but only 44% of officers manage people; 25% of people managers is 7,557. The mandate is about manager cost, and C cuts it by 25.1%. If you want more value, my fallback is D.',
     'Options sheet; 14,092 vs 7,557', 'Strategy Frontier → frontier chart; Copilot: "Is the CFO right about 14,000 VPs?"', 'Hold C; offer D'),
    ('CRO (Flowers)', '"My teams need spans of 6. Your average-span target guts risk oversight."',
     'Risk is different, and the plan treats it differently: option C exempts Risk from the cost cut, managers 2,617 to 2,589, average span 6.0. But at span 6, one leader reaches only 9,331 people within 7 layers, and Risk has 15,549. That is arithmetic. So Risk needs exception EX-01, and other units carry about 8.24 so the bank still averages 8.',
     'Capacity 9,331 vs 15,549', 'Exceptions → raw vs approved compliance; Copilot: "Can IRM keep spans of 6 and stay within 7 layers?"', 'Hold the layer rule; give on spans via exception'),
    ('CIB (Rivas)', '"We are growing. Why cut my managers when expense is up because revenue is up?"',
     'Your segment is growing: expense up 7.8%, revenue up too. That is why C is gentle on CIB: manager roles 1,739 to 1,608. Option A would take you to 901. Managers with fewer than six reports are covered by exception EX-03.',
     'Segment Expense sheet; CIB 1,739 → 1,608', 'Org Design Studio → units table, CIB row', 'Hold'),
    ('Consumer (Santos)', '"Branch managers run 4,068 branches. One manager cannot run 15 people across two branches."',
     'I agree, and the plan does not do that. Branches have a span cap of 12. About 11% of branch manager roles are removed and no branch exception is needed. Which branches and which people is a decision for your leaders, not my model.',
     'Span cap 12; 11% of roles', 'Org Design Studio → CBL_BRANCH row', 'Hold'),
    ('CHRO (Ling)', '"Will this hit older workers or women harder? Is the model picking people?"',
     'The model never picks people; it decides how many roles per unit. Selection uses span need, rating and critical skills only. I screen the outcome anyway: 2 of 9 screens are flagged for counsel. 2,531 people aged 40+ need the OWBPA disclosure, with 45 days to consider and 7 to revoke.',
     '2 of 9 flags; 2,531 disclosures', 'People Impact → adverse-impact screen, notice plan (read flagged screens from screen)', 'Hold; counsel review'),
    ('COO / Tech (Powell, Engle)', '"Our managers also run contractors. Leaving them out makes us look worse."',
     'You are right that it matters: 8,552 of 21,381 contingent workers are directed by 4,964 managers, about 1.7 hidden reports each. Counting them, the span is 8.44, not 8.08 (memo §3). I report 8.08 because the mandate counts employees, and I show both.',
     '8,552 of 21,381; span 8.44', 'Copilot: "What is the span including contingent workers?"', 'Hold; show both'),
    ('Anyone, if they will not move', '"We still disagree."',
     'I do not think more numbers will settle this. A buys about $1.5bn of value with about 2,900 more people leaving and thinner risk oversight. That is a values decision for this committee, not for my model. I recommend C; if you choose A or D, the plan is ready for either.',
     'Options sheet: price of C', 'Strategy Frontier → Weights sliders', 'Hand the decision back'),
]
r0, r1 = table(ws, 4, ['OC member', 'Objection', 'Your answer (word for word)', 'Evidence', 'What to click', 'Position'], pb, [22, 36, 80, 26, 40, 20])
for r in range(r0, r1 + 1):
    ws.cell(r, 3).fill = SAY_FILL

# ------------------------------------------------------------------ 12 Session plan
ws = sheet('Session Plan', 'The two-hour working session', 'Minutes and running clock are formulas. App: ' + APP)
sp = [
    (1, 'Recommendation', 20, 'Strategy Frontier; Financial Impact; Exceptions; Transformation Roadmap', 'Answer and four asks by minute 5',
     'My recommendation is option C: it meets all five mandates by December 2027, with two conditions. I need four decisions from you today.'),
    (2, 'Sources', 15, 'Evidence & Research → Fact base; filing PDFs', 'Every fact traced to a page in 30 seconds',
     'That is F14, the 2026 proxy, page 83. It describes 2025, was published 18 March 2026, and I accessed it on 9 December 2026.'),
    (3, 'Under the hood', 25, 'Data Science Lab; Org Design Studio; What-if; code', 'Explain one part, change one thing live',
     'I build a synthetic bank with a fixed seed, optimise roles per unit, redeploy, turn it into cash flows, and screen fairness.'),
    (4, 'New information', 25, 'New Info; Decision Copilot', 'Update aloud: what changed, what did not',
     'First, is it verified? Second, which input? Third, run it. Fourth, read the mandates. Fifth, the decision.'),
    (5, 'Pushback', 20, 'Challenge; Strategy Frontier; Exceptions; Copilot', 'Disagree with evidence, not opinion',
     'You are right that… Here is what the data shows… So I hold / I change my view on…'),
    (6, 'Leading the work', 15, 'Transformation Roadmap; Leadership Session', 'How a team runs this every quarter',
     'Same code, same seed, new facts every quarter, so a change in the answer comes from the facts, not the model.'),
]
r0, r1 = table(ws, 4, ['#', 'Segment', 'Minutes', 'Starts at minute', 'Ends at minute', 'Open these pages', 'Goal', 'Opening line'],
               [(a, b, c, None, None, d, e, f) for a, b, c, d, e, f in sp], [4, 18, 10, 14, 14, 40, 34, 70], fonts={3: INPUT})
for r in range(r0, r1 + 1):
    ws.cell(r, 4, 0 if r == r0 else f'=E{r - 1}')
    ws.cell(r, 5, f'=D{r}+C{r}')
    for c in (4, 5):
        ws.cell(r, c).font, ws.cell(r, c).border = BODY, BOX
    ws.cell(r, 8).fill = SAY_FILL
ws.cell(r1 + 1, 2, 'Total minutes').font = BOLD
ws.cell(r1 + 1, 3, f'=SUM(C{r0}:C{r1})').font = BOLD
ws.cell(r1 + 2, 2, 'Fits 2 hours?').font = BOLD
ws.cell(r1 + 2, 3, f'=IF(C{r1 + 1}=120,"Yes","Adjust")').font = BODY
row = r1 + 4
prep = ['Before the session:', '1. python -m pytest -q → expect 128 passed (about 1.5 min). Only claim it if you saw it today.',
        '2. python -m uvicorn app.api:app --port 8027 → wait about 45 s for warm-up.', f'3. Open {APP}: status pill should read "Live · engine ready".',
        '4. Open tabs in session order; open the memo, fact base, register and calibration CSVs in a second window.',
        '5. Try the bank EEO-1 link once in your own browser; if it still fails, keep U01 unresolved.']
for i, s in enumerate(prep):
    ws.cell(row + i, 2, s).font = BOLD if i == 0 else BODY

# ------------------------------------------------------------------ 13 Deliverables
ws = sheet('Deliverables', 'The six deliverables vs the brief', 'Two items are over length today. Do not claim they meet the limit until they are cut.')
dl = [
    ('Decision memo', '≤3 pages, for the OC, recommendation first', 'docs/DECISION_MEMO.md', 'Fix: about 5 pages', 'Cut to 3: keep §1, mandate table, money table, four asks; move OC answers and risks to an appendix.'),
    ('Fact base', '15+ facts with document, page/section, as-of and access date', 'outputs/fact_base.csv (36 facts)', 'Meets', 'See Fact Base sheet.'),
    ('Assumption register', 'Every parameter tagged, with source/rationale and sensitivity', 'outputs/assumption_register.csv (61 rows)', 'Meets', 'See Assumptions sheet.'),
    ('Simulation', 'Code, current and future CSVs, fixed seed, calibration vs every target', 'simplify/; outputs/current_state.csv, future_state.csv; calibration_table.csv', 'Meets', 'Seeds 2027 and 7; 19 of 19 targets within tolerance.'),
    ('Decision tool', 'Runs from instructions in <10 minutes; assumptions are inputs', 'README "Run it"; What-if and New Info levers', 'Meets', 'Calibrate ~4 s, export ~25 s, start ~45 s.'),
    ('Research and AI log', '≤1 page: tools, what was verified, where a tool was wrong', 'docs/RESEARCH_AND_AI_LOG.md', 'Fix: about 3 pages', 'Cut to 1 page.'),
]
r0, r1 = table(ws, 4, ['Deliverable', 'Brief requires', 'Where it is', 'Status', 'Note'], dl, [22, 46, 46, 18, 56])
for r in range(r0, r1 + 1):
    ws.cell(r, 4).fill = OK_FILL if ws.cell(r, 4).value == 'Meets' else BAD_FILL
ws.cell(r1 + 2, 1, 'Meeting the brief').font = BOLD
ws.cell(r1 + 2, 2, f'=COUNTIF(D{r0}:D{r1},"Meets")&" of "&COUNTA(A{r0}:A{r1})').font = BODY
dv = DataValidation(type='list', formula1='"Meets,Fix: about 5 pages,Fix: about 3 pages,Fixed"', allow_blank=False)
ws.add_data_validation(dv)
dv.add(f'D{r0}:D{r1}')
ws.cell(r1 + 3, 1, 'Status cells have a drop-down: set to "Fixed" after cutting to length.').font = SUB

# ------------------------------------------------------------------ 14 Rehearsal log
ws = sheet('Rehearsal Log', 'Rehearsal log', 'Fill in the yellow cells while you practise. Row 5 is an example; overwrite or delete it.')
r0, r1 = table(ws, 4, ['Date', 'Segment', 'Question practised', 'Time taken (min)', 'Target (min)', 'Over/under', 'Number I got wrong or forgot', 'Fix'],
               [('2026-12-11', 'Pushback', 'CRO: spans of 6', 3, 2, None, 'Said 9,000 instead of 9,331', 'Re-read Pushback sheet row 2')],
               [12, 18, 36, 16, 12, 12, 34, 34])
for r in range(r0, r0 + 30):
    for c in range(1, 9):
        cell = ws.cell(r, c)
        cell.border = BOX
        if c != 6:
            cell.fill = KEY_FILL
            if r > r0:
                cell.font = INPUT
    ws.cell(r, 6, f'=IF(D{r}="","",D{r}-E{r})').font = BODY
dv2 = DataValidation(type='list', formula1='"Recommendation,Sources,Under the hood,New information,Pushback,Leading the work"', allow_blank=True)
ws.add_data_validation(dv2)
dv2.add(f'B{r0}:B{r0 + 29}')

for w in wb.worksheets:
    w.sheet_properties.tabColor = NAVY if w.title in ('Start Here', 'Session Plan', 'Pushback') else GOLD
    w.page_setup.orientation = 'landscape'
    w.page_setup.fitToWidth = 1
    w.sheet_properties.pageSetUpPr.fitToPage = True
    w.page_setup.fitToHeight = 0

wb.save(OUT)
print('wrote', OUT.relative_to(ROOT))
