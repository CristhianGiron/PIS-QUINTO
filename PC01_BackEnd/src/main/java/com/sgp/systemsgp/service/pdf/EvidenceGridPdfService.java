package com.sgp.systemsgp.service.pdf;

import com.sgp.systemsgp.dto.practicephoto.PracticePhotoResponse;
import com.sgp.systemsgp.service.PracticePhotoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/** Uses the same APA-style figure grid for standalone exports and L.1 annexes. */
@Service
@RequiredArgsConstructor
public class EvidenceGridPdfService {

    private final PracticePhotoService practicePhotoService;
    private final PdfExportService pdfExportService;

    public byte[] createForEnrollment(Long enrollmentId, String username) {
        List<PracticePhotoResponse> photos = practicePhotoService.enrollmentPhotos(enrollmentId, username);
        if (photos.isEmpty()) {
            throw new com.sgp.systemsgp.exception.BadRequestException(
                    "Esta práctica todavía no tiene evidencias fotográficas para exportar");
        }

        List<PdfExportService.PdfEvidenceImage> figures = photos.stream().map(photo -> {
            var content = practicePhotoService.getContent(photo.getId(), username);
            return new PdfExportService.PdfEvidenceImage(photo.getOriginalFilename(), content.getData(),
                    photo.getPracticeDate(), photo.getDescription());
        }).toList();
        return pdfExportService.createEvidencePdf(figures);
    }

    public byte[] create(List<PdfExportService.PdfEvidenceImage> figures) {
        return pdfExportService.createEvidencePdf(figures);
    }
}
