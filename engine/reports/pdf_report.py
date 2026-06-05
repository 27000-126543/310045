import sys
import json
from pathlib import Path
from datetime import datetime

def generate_pdf_report(plan_data, output_path):
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.units import mm
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
    except ImportError:
        print("reportlab not available, generating text report instead")
        return _generate_text_report(plan_data, output_path)
    
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=20*mm,
        leftMargin=20*mm,
        topMargin=20*mm,
        bottomMargin=20*mm
    )
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Title'],
        fontSize=18,
        textColor=colors.HexColor('#0A1929'),
        spaceAfter=6*mm
    )
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=13,
        textColor=colors.HexColor('#1B3A5F'),
        spaceBefore=6*mm,
        spaceAfter=3*mm
    )
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=10,
        leading=14
    )
    
    elements = []
    
    elements.append(Paragraph('Radiotherapy Treatment Plan Report', title_style))
    elements.append(Paragraph(f'Generated: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}', body_style))
    elements.append(Paragraph(f'Plan ID: {plan_data.get("planId", "N/A")}', body_style))
    elements.append(Spacer(1, 4*mm))
    
    elements.append(Paragraph('Patient Information', heading_style))
    patient_data = [
        ['Field', 'Value'],
        ['Patient Name', plan_data.get('patientName', 'N/A')],
        ['Plan Name', plan_data.get('planName', 'N/A')],
        ['Diagnosis', plan_data.get('diagnosis', 'N/A')],
        ['Created', plan_data.get('createdAt', 'N/A')],
    ]
    patient_table = Table(patient_data, colWidths=[50*mm, 100*mm])
    patient_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0A1929')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F4F8')]),
    ]))
    elements.append(patient_table)
    elements.append(Spacer(1, 4*mm))
    
    elements.append(Paragraph('Beam Configuration', heading_style))
    beams = plan_data.get('beams', [])
    if beams:
        beam_data = [['#', 'Particle', 'Energy (MV)', 'Angle (\u00b0)', 'Weight']]
        for i, beam in enumerate(beams):
            beam_data.append([
                str(i + 1),
                beam.get('particleType', 'photon'),
                str(beam.get('energy', 6)),
                str(beam.get('angle', 0)),
                f"{beam.get('weight', 1.0):.2f}"
            ])
        beam_table = Table(beam_data, colWidths=[15*mm, 30*mm, 30*mm, 30*mm, 30*mm])
        beam_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0A1929')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F4F8')]),
        ]))
        elements.append(beam_table)
    else:
        elements.append(Paragraph('No beam data available', body_style))
    elements.append(Spacer(1, 4*mm))
    
    elements.append(Paragraph('Dose Statistics', heading_style))
    tc = plan_data.get('targetCoverage', 0)
    oar = plan_data.get('oarMaxDose', 0)
    ci = plan_data.get('conformityIndex', 0)
    hi = plan_data.get('homogeneityIndex', 0)
    
    dose_data = [
        ['Metric', 'Value', 'Reference', 'Status'],
        ['Target Coverage', f'{tc:.1f}%', '\u226595%', 'PASS' if tc >= 95 else 'FAIL'],
        ['OAR Max Dose', f'{oar:.1f} Gy', '\u226445 Gy', 'PASS' if oar <= 45 else 'FAIL'],
        ['Conformity Index', f'{ci:.2f}', '\u22650.8', 'PASS' if ci >= 0.8 else 'WARN'],
        ['Homogeneity Index', f'{hi:.2f}', '\u22640.1', 'PASS' if hi <= 0.1 else 'WARN'],
    ]
    dose_table = Table(dose_data, colWidths=[45*mm, 30*mm, 30*mm, 25*mm])
    dose_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0A1929')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F4F8')]),
    ]))
    
    for i in range(1, len(dose_data)):
        status = dose_data[i][3]
        if status == 'PASS':
            dose_table.setStyle(TableStyle([
                ('TEXTCOLOR', (3, i), (3, i), colors.HexColor('#4CAF50')),
                ('FONTNAME', (3, i), (3, i), 'Helvetica-Bold'),
            ]))
        elif status == 'FAIL':
            dose_table.setStyle(TableStyle([
                ('TEXTCOLOR', (3, i), (3, i), colors.HexColor('#FF5252')),
                ('FONTNAME', (3, i), (3, i), 'Helvetica-Bold'),
            ]))
        elif status == 'WARN':
            dose_table.setStyle(TableStyle([
                ('TEXTCOLOR', (3, i), (3, i), colors.HexColor('#FF9800')),
                ('FONTNAME', (3, i), (3, i), 'Helvetica-Bold'),
            ]))
    
    elements.append(dose_table)
    elements.append(Spacer(1, 4*mm))
    
    dvh_data = plan_data.get('dvhData', {})
    if dvh_data:
        elements.append(Paragraph('DVH Summary', heading_style))
        dose_bins = dvh_data.get('dose_bins', [])
        target_vol = dvh_data.get('target_volume', [])
        
        d2 = target_vol[2] if len(target_vol) > 2 else 0
        d5 = target_vol[5] if len(target_vol) > 5 else 0
        d50 = target_vol[min(25, len(target_vol)-1)] if len(target_vol) > 25 else 0
        d95 = target_vol[min(47, len(target_vol)-1)] if len(target_vol) > 47 else 0
        
        dvh_summary = [
            ['Parameter', 'Value'],
            ['D2% (Gy)', f'{d2:.1f}'],
            ['D5% (Gy)', f'{d5:.1f}'],
            ['D50% (Gy)', f'{d50:.1f}'],
            ['D95% (Gy)', f'{d95:.1f}'],
            ['Bins', str(len(dose_bins))],
        ]
        dvh_table = Table(dvh_summary, colWidths=[50*mm, 50*mm])
        dvh_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0A1929')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F4F8')]),
        ]))
        elements.append(dvh_table)
        elements.append(Spacer(1, 4*mm))
    
    opt_count = plan_data.get('optimizationCount', 0)
    elements.append(Paragraph('Optimization History', heading_style))
    opt_data = [
        ['Parameter', 'Value'],
        ['Total Optimizations', str(opt_count)],
        ['Status', plan_data.get('status', 'N/A')],
        ['Technique', plan_data.get('technique', 'N/A')],
        ['Total Dose', f"{plan_data.get('totalDose', 0)} Gy"],
        ['Fractions', str(plan_data.get('fractions', 0))],
    ]
    opt_table = Table(opt_data, colWidths=[50*mm, 80*mm])
    opt_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0A1929')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CCCCCC')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F4F8')]),
    ]))
    elements.append(opt_table)
    elements.append(Spacer(1, 8*mm))
    
    elements.append(Paragraph('--- End of Report ---', ParagraphStyle(
        'Footer', parent=body_style, alignment=1, textColor=colors.grey
    )))
    
    doc.build(elements)
    print(f"PDF report generated: {output_path}")
    return str(output_path)


def _generate_text_report(plan_data, output_path):
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    with open(output_path.with_suffix('.txt'), 'w') as f:
        f.write("Radiotherapy Treatment Plan Report\n")
        f.write("=" * 50 + "\n\n")
        f.write(f"Plan ID: {plan_data.get('planId', 'N/A')}\n")
        f.write(f"Patient: {plan_data.get('patientName', 'N/A')}\n")
        f.write(f"Target Coverage: {plan_data.get('targetCoverage', 0):.1f}%\n")
        f.write(f"OAR Max Dose: {plan_data.get('oarMaxDose', 0):.1f} Gy\n")
        f.write(f"Status: {plan_data.get('status', 'N/A')}\n")
    
    print(f"Text report generated: {output_path.with_suffix('.txt')}")
    return str(output_path.with_suffix('.txt'))


if __name__ == '__main__':
    plan_data = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    output_path = sys.argv[2] if len(sys.argv) > 2 else 'data/reports/report.pdf'
    
    result = generate_pdf_report(plan_data, output_path)
    print(json.dumps({'success': True, 'path': result}))
