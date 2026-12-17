package com.sgp.systemsgp.controller;

import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.Institution;
import com.sgp.systemsgp.repository.InstitutionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.StringUtils;
import java.io.IOException;
import java.util.Map;
import java.util.Locale;

@RestController @RequestMapping("/api/institutions/{id}/agreement-document") @RequiredArgsConstructor
public class InstitutionAgreementController {
    private static final long MAX_SIZE = 10L * 1024 * 1024;
    private final InstitutionRepository institutions;
    private final JdbcTemplate jdbc;

    @PutMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@institutionCatalogAccess.canManage(authentication.name, #id)")
    @Transactional
    public void upload(@PathVariable Long id,@RequestParam("file") MultipartFile file) {
        if(file==null||file.isEmpty()) throw new BadRequestException("Selecciona el PDF del convenio u oficio.");
        if(file.getSize()>MAX_SIZE) throw new BadRequestException("El documento no puede superar 10 MB.");
        String filename=StringUtils.cleanPath(file.getOriginalFilename()==null?"convenio.pdf":file.getOriginalFilename());
        if(!filename.toLowerCase(Locale.ROOT).endsWith(".pdf") || (StringUtils.hasText(file.getContentType())&&!"application/pdf".equalsIgnoreCase(file.getContentType()))) throw new BadRequestException("El convenio u oficio debe estar en formato PDF.");
        try { byte[] data=file.getBytes(); if(data.length<5||data[0]!='%'||data[1]!='P'||data[2]!='D'||data[3]!='F'||data[4]!='-') throw new BadRequestException("El archivo seleccionado no contiene una cabecera PDF válida."); get(id);
            jdbc.update("INSERT INTO institution_agreement_documents (institution_id, original_filename, file_size, data) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE original_filename=VALUES(original_filename), file_size=VALUES(file_size), data=VALUES(data)", id, filename, data.length, data);
        }
        catch(IOException e) { throw new BadRequestException("No se pudo leer el PDF seleccionado."); }
    }

    @GetMapping @PreAuthorize("@institutionCatalogAccess.canRead(authentication.name, #id)") @Transactional(readOnly=true)
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        get(id);
        Map<String,Object> document = jdbc.query("SELECT original_filename, file_size, data FROM institution_agreement_documents WHERE institution_id = ?", rs -> rs.next() ? Map.of("filename",rs.getString("original_filename"),"size",rs.getLong("file_size"),"data",rs.getBytes("data")) : null,id);
        if(document==null) throw new NotFoundException("La institución aún no tiene convenio u oficio adjunto.");
        byte[] data=(byte[])document.get("data"); String filename=(String)document.get("filename"); Long size=(Long)document.get("size");
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).contentLength(size).header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(filename).build().toString()).body(data);
    }

    @DeleteMapping @PreAuthorize("@institutionCatalogAccess.canManage(authentication.name, #id)") @Transactional
    public void delete(@PathVariable Long id) { get(id); jdbc.update("DELETE FROM institution_agreement_documents WHERE institution_id = ?",id); }

    private Institution get(Long id) { return institutions.findByIdAndDeletedFalse(id).orElseThrow(()->new NotFoundException("Institución no encontrada.")); }
}
