package com.example.personalized_rag.document.service;

import com.example.personalized_rag.document.dto.ExtractedPage;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

import org.apache.tika.io.TikaInputStream;
import org.apache.tika.metadata.Metadata;
import org.apache.tika.parser.AutoDetectParser;
import org.apache.tika.parser.ParseContext;
import org.apache.tika.sax.BodyContentHandler;

import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class DocumentTextExtractor {

    public List<ExtractedPage> extract(Path filePath) throws Exception {

        if (!Files.exists(filePath)) {
            throw new IOException("Document file does not exist");
        }

        String filename = filePath.getFileName()
                .toString()
                .toLowerCase(Locale.ROOT);

        if (filename.endsWith(".pdf")) {
            return extractPdf(filePath);
        }

        if (filename.endsWith(".docx")) {
            return extractDocx(filePath);
        }

        if (filename.endsWith(".txt")) {
            return extractTxt(filePath);
        }

        throw new IllegalArgumentException(
                "Unsupported document format"
        );
    }

    private List<ExtractedPage> extractPdf(Path filePath)
            throws IOException {

        List<ExtractedPage> pages = new ArrayList<>();

        try (PDDocument document = Loader.loadPDF(filePath.toFile())) {

            PDFTextStripper stripper = new PDFTextStripper();

            int totalPages = document.getNumberOfPages();

            for (int page = 1; page <= totalPages; page++) {

                stripper.setStartPage(page);
                stripper.setEndPage(page);

                String text = stripper.getText(document).trim();

                pages.add(new ExtractedPage(page, text));
            }
        }

        return pages;
    }

    private List<ExtractedPage> extractDocx(Path filePath)
            throws Exception {

        AutoDetectParser parser = new AutoDetectParser();

        Metadata metadata = new Metadata();
        ParseContext context = new ParseContext();

        BodyContentHandler handler =
                new BodyContentHandler(-1);

        try (TikaInputStream inputStream =
                     TikaInputStream.get(filePath)) {

            parser.parse(
                    inputStream,
                    handler,
                    metadata,
                    context
            );
        }

        String text = handler.toString().trim();

        return List.of(new ExtractedPage(1, text));
    }

    private List<ExtractedPage> extractTxt(Path filePath)
            throws IOException {

        String text = Files.readString(filePath).trim();

        return List.of(new ExtractedPage(1, text));
    }
}