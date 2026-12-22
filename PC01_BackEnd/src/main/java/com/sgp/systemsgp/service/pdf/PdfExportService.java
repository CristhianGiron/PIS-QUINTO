/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PdfExportService.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa la lógica de aplicación de los documentos PDF.
 */

package com.sgp.systemsgp.service.pdf;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.interactive.action.PDActionURI;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationLink;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDBorderStyleDictionary;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class PdfExportService extends PdfLayoutSupport {

    public PdfSection section(
            String title,
            List<PdfField> fields) {

        return new PdfSection(title, fields, List.of(), List.of());
    }

    public PdfSection sectionWithTables(
            String title,
            List<PdfField> fields,
            List<PdfWeekTable> weekTables) {

        return new PdfSection(title, fields, weekTables, List.of());
    }

    public PdfSection sectionWithScheduleMatrices(
            String title,
            List<PdfField> fields,
            List<PdfScheduleMatrix> scheduleMatrices) {

        return new PdfSection(title, fields, List.of(), scheduleMatrices);
    }

    public PdfField field(
            String label,
            Object value) {

        return new PdfField(label, formatValue(value));
    }

    public PdfWeekTable weekTable(List<PdfWeekRow> rows) {

        return new PdfWeekTable(rows == null ? List.of() : rows);
    }

    public PdfWeekRow weekRow(
            Integer weekNumber,
            LocalDate startDate,
            LocalDate endDate,
            String bodyLabel,
            String bodyText) {

        return new PdfWeekRow(
                "SEMANA " + (weekNumber == null ? "" : weekNumber),
                formatAcademicRange(startDate, endDate),
                bodyLabel,
                bodyText);
    }

    public PdfScheduleMatrix scheduleMatrix(
            String title,
            List<PdfScheduleRow> rows) {

        return new PdfScheduleMatrix(
                title,
                rows == null ? List.of() : rows);
    }

    public PdfScheduleRow scheduleRow(
            Integer weekNumber,
            LocalDate startDate,
            LocalDate endDate,
            String activityText) {

        return new PdfScheduleRow(weekNumber, startDate, endDate, activityText);
    }

    public byte[] createPdf(
            String title,
            List<PdfSection> sections) {
        return createPdf(title, sections, null);
    }

    public byte[] createPdf(String title, List<PdfSection> sections, byte[] letterhead) {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {

            PdfWriter writer = new PdfWriter(
                    document,
                    new PDType1Font(Standard14Fonts.FontName.TIMES_ROMAN),
                    new PDType1Font(Standard14Fonts.FontName.TIMES_BOLD));

            writer.universityBranding = !isInstitutionalFinalReport(title);
            writer.pageNumbers = academicTitle(title).equals("INFORME DE ACTIVIDADES CUMPLIDAS");
            if (isInstitutionalFinalReport(title)) {
                writer.letterhead = letterhead;
                writer.writeLetterhead();
                writer.writeInstitutionalFinalHeader();
            } else {
                writer.writeCover(title, sections);
            }

            int sectionNumber = 1;

            for (PdfSection section : sections) {
                if (writer.writeSection(section, sectionNumber)) {
                    sectionNumber++;
                }
            }

            writer.close();
            document.save(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF", exception);
        }
    }

    public byte[] createInterviewPdf(String title, List<PdfInterviewQuestion> questions,
            String interviewer, String respondent, String responseDate) {
        return createPracticeFormPdf(title, questions, interviewer, respondent, responseDate, false, false);
    }

    public byte[] createInterviewPdf(String title, List<PdfInterviewQuestion> questions,
            String interviewer, String respondent, String responseDate, boolean blankCopy) {
        return createPracticeFormPdf(title, questions, interviewer, respondent, responseDate, blankCopy, false);
    }

    public byte[] createPracticeFormPdf(String title, List<PdfInterviewQuestion> questions,
            String interviewer, String respondent, String responseDate, boolean blankCopy, boolean observation) {
        return createPracticeFormPdf(title, questions, interviewer, respondent, responseDate,
                blankCopy, observation, null, null);
    }

    public byte[] createPracticeFormPdf(String title, List<PdfInterviewQuestion> questions,
            String interviewer, String respondent, String responseDate, boolean blankCopy,
            boolean observation, String institution, String course) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(document,
                    new PDType1Font(Standard14Fonts.FontName.TIMES_ROMAN),
                    new PDType1Font(Standard14Fonts.FontName.TIMES_BOLD));
            writer.universityBranding = true;
            writer.writeInterviewDocument(title, questions, interviewer, respondent, responseDate,
                    blankCopy, observation, institution, course);
            writer.close();
            document.save(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF de la entrevista", exception);
        }
    }

    public byte[] createAnnexSeparatorPdf(String title) {
        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(document,
                    new PDType1Font(Standard14Fonts.FontName.TIMES_ROMAN),
                    new PDType1Font(Standard14Fonts.FontName.TIMES_BOLD));
            writer.universityBranding = true;
            writer.writeAnnexSeparators(List.of(title));
            writer.close();
            document.save(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el separador del anexo", exception);
        }
    }

    public byte[] createEvidencePdf(List<PdfEvidenceImage> images) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (images == null || images.isEmpty()) return new byte[0];
            PDFont regular = new PDType1Font(Standard14Fonts.FontName.TIMES_ROMAN);
            PDFont bold = new PDType1Font(Standard14Fonts.FontName.TIMES_BOLD);
            PDFont italic = new PDType1Font(Standard14Fonts.FontName.TIMES_ITALIC);
            final int perPage = 6;
            final float margin = 30F, gapX = 12F, gapY = 18F, cellHeight = 333F;
            for (int start = 0; start < images.size(); start += perPage) {
                PDPage page = new PDPage(PDRectangle.A4);
                document.addPage(page);
                try (PDPageContentStream stream = new PDPageContentStream(document, page)) {
                    float pageWidth = page.getMediaBox().getWidth();
                    float pageHeight = page.getMediaBox().getHeight();
                    landscapeHeader(document, stream, pageWidth, pageHeight);
                    float cellWidth = (pageWidth - 2F * margin - 2F * gapX) / 3F;
                    float firstTop = pageHeight - 98F;
                    int end = Math.min(start + perPage, images.size());
                    for (int index = start; index < end; index++) {
                        PdfEvidenceImage evidence = images.get(index);
                        int slot = index - start;
                        int row = slot / 3, column = slot % 3;
                        float x = margin + column * (cellWidth + gapX);
                        float top = firstTop - row * (cellHeight + gapY);
                        drawEvidenceFigure(document, stream, evidence, index + 1, x, top,
                                cellWidth, regular, bold, italic);
                    }
                }
            }
            document.save(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudieron integrar las evidencias fotográficas en el PDF", exception);
        }
    }

    private void drawEvidenceFigure(PDDocument document, PDPageContentStream stream, PdfEvidenceImage evidence,
            int number, float x, float top, float width, PDFont regular, PDFont bold, PDFont italic) throws IOException {
        float y = top;
        writeEvidenceText(stream, "FIGURA " + number, bold, 11F, x, y);
        y -= 18F;
        String title = evidence.description() != null && !evidence.description().isBlank()
                ? evidence.description() : evidence.label();
        y = writeEvidenceParagraph(stream, title == null || title.isBlank() ? "Evidencia fotográfica de la práctica" : title,
                italic, 11F, x, y, width, 13F, 4);
        float imageHeight = 145F;
        float imageY = y - imageHeight - 7F;
        BufferedImage source = ImageIO.read(new java.io.ByteArrayInputStream(evidence.content()));
        if (source == null) throw new IllegalArgumentException("Una evidencia no está en un formato de imagen compatible.");
        PDImageXObject image = LosslessFactory.createFromImage(document, source);
        float scale = Math.min(width / image.getWidth(), imageHeight / image.getHeight());
        float drawnWidth = image.getWidth() * scale, drawnHeight = image.getHeight() * scale;
        stream.drawImage(image, x + (width - drawnWidth) / 2F, imageY + (imageHeight - drawnHeight) / 2F,
                drawnWidth, drawnHeight);
        String note = "Nota. Evidencia fotográfica de la práctica";
        if (evidence.practiceDate() != null) {
            String date = evidence.practiceDate().getDayOfMonth() + " de "
                    + evidence.practiceDate().getMonth().getDisplayName(TextStyle.FULL, java.util.Locale.forLanguageTag("es-EC"))
                    + " de " + evidence.practiceDate().getYear();
            note += ", registrada el " + date;
        }
        writeEvidenceParagraph(stream, note + ".", italic, 10F, x, imageY - 18F, width, 12F, 5);
    }

    private float writeEvidenceParagraph(PDPageContentStream stream, String value, PDFont font, float size,
            float x, float y, float width, float leading, int maxLines) throws IOException {
        String normalized = safePdfText(value == null ? "" : value).replaceAll("\\s+", " ").trim();
        if (normalized.isEmpty()) return y - leading;
        List<String> lines = new ArrayList<>();
        StringBuilder line = new StringBuilder();
        for (String word : normalized.split(" ")) {
            String candidate = line.isEmpty() ? word : line + " " + word;
            if (!line.isEmpty() && font.getStringWidth(candidate) / 1000F * size > width) {
                lines.add(line.toString());
                line = new StringBuilder(word);
                if (lines.size() == maxLines) {
                    lines.set(maxLines - 1, evidenceEllipsis(lines.get(maxLines - 1), font, size, width));
                    break;
                }
            } else line = new StringBuilder(candidate);
        }
        if (lines.size() < maxLines && !line.isEmpty()) lines.add(line.toString());
        float currentY = y;
        for (String text : lines) {
            writeEvidenceText(stream, text, font, size, x, currentY);
            currentY -= leading;
        }
        return currentY - 3F;
    }

    private String evidenceEllipsis(String text, PDFont font, float size, float width) throws IOException {
        String result = text;
        while (!result.isEmpty() && font.getStringWidth(result + "...") / 1000F * size > width) {
            result = result.substring(0, result.length() - 1);
        }
        return result + (result.isEmpty() ? "" : "...");
    }

    private void writeEvidenceText(PDPageContentStream stream, String text, PDFont font, float size, float x, float y)
            throws IOException {
        stream.beginText();
        stream.setFont(font, size);
        stream.setNonStrokingColor(java.awt.Color.BLACK);
        stream.newLineAtOffset(x, y);
        stream.showText(safePdfText(text));
        stream.endText();
    }

    private String safePdfText(String value) {
        if (value == null || value.isBlank()) return "Evidencia fotográfica";
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return normalized.replaceAll("[^\\x20-\\x7E]", " ").replaceAll("\\s+", " ").trim();
    }

    public record PdfEvidenceImage(String label, byte[] content, java.time.LocalDate practiceDate, String description) {
        public PdfEvidenceImage(String label, byte[] content) { this(label, content, null, null); }
    }

    public byte[] createCompletedActivityRecordPdf(PdfCompletedActivityRecord record) {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {

            CompletedActivityRecordPdfWriter writer =
                    new CompletedActivityRecordPdfWriter(document);
            writer.write(record);
            writer.close();
            document.save(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF", exception);
        }
    }

    public byte[] createPracticeFollowUpReportPdf(PdfPracticeFollowUpReport report) {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {

            PracticeFollowUpReportPdfWriter writer =
                    new PracticeFollowUpReportPdfWriter(document);
            writer.write(report);
            writer.close();
            document.save(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF", exception);
        }
    }

    public byte[] createActivityEvaluationPdf(PdfActivityEvaluation evaluation) {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {

            ActivityEvaluationPdfWriter writer =
                    new ActivityEvaluationPdfWriter(document);
            writer.write(evaluation);
            writer.close();
            document.save(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF", exception);
        }
    }

    public record PdfSection(
            String title,
            List<PdfField> fields,
            List<PdfWeekTable> weekTables,
            List<PdfScheduleMatrix> scheduleMatrices) {
    }

    public record PdfField(String label, String value) {
    }

    public record PdfInterviewQuestion(Integer order, String prompt, String answer,
            String type, List<String> options, Integer scaleMin, Integer scaleMax,
            String observationSection, String answerLabel) {
    }

    public record PdfWeekTable(List<PdfWeekRow> rows) {
    }

    public record PdfWeekRow(String weekLabel, String dateRange, String bodyLabel, String bodyText) {
    }

    public record PdfScheduleMatrix(String title, List<PdfScheduleRow> rows) {
    }

    public record PdfScheduleRow(Integer weekNumber, LocalDate startDate, LocalDate endDate, String activityText) {
    }

    public record PdfCompletedActivityRecord(
            String educationalInstitutionName,
            String practiceType,
            String studentFullName,
            String studentIdentification,
            String cycle,
            String academicPeriod,
            String developmentMode,
            Integer totalMinutes,
            LocalDate deliveryDate,
            String studentSignatureName,
            String institutionalTutorName,
            List<PdfCompletedActivityEntry> entries) {
    }

    public record PdfCompletedActivityEntry(
            LocalDate activityDate,
            LocalTime startTime,
            LocalTime endTime,
            Integer totalMinutes,
            String developedActivities,
            String evidenceLink,
            byte[] evidenceImage) {
        public PdfCompletedActivityEntry(LocalDate activityDate, LocalTime startTime, LocalTime endTime,
                Integer totalMinutes, String developedActivities, String evidenceLink) {
            this(activityDate, startTime, endTime, totalMinutes, developedActivities, evidenceLink, null);
        }
    }

    public record PdfPracticeFollowUpReport(
            String educationalInstitutionName,
            String practiceType,
            String studentFullName,
            String studentIdentification,
            String cycle,
            String academicPeriod,
            String developmentMode,
            Integer totalMinutes,
            LocalDate deliveryDate,
            String academicTutorName,
            String academicTutorRole,
            List<PdfPracticeFollowUpSession> sessions) {
    }

    public record PdfPracticeFollowUpSession(
            LocalDate supervisionDate,
            LocalTime startTime,
            LocalTime endTime,
            Integer totalMinutes,
            String supervisedActivities,
            String observations) {
    }

    public record PdfActivityEvaluation(
            String educationalInstitutionName,
            String practiceType,
            String studentFullName,
            String studentIdentification,
            String cycle,
            String academicPeriod,
            String developmentMode,
            Integer hoursCompleted,
            BigDecimal activitiesCompletionPercentage,
            LocalDate evaluationDate,
            String academicTutorName,
            String academicTutorRole,
            List<PdfActivityEvaluationAspect> aspects) {
    }

    public record PdfActivityEvaluationAspect(
            String aspectType,
            String item,
            String level,
            Integer score) {
    }

}
