package main

import (
	"compress/gzip"
	"context"
	"errors"
	"flag"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

func registerMimeTypes() {
	types := map[string]string{
		".html":  "text/html; charset=utf-8",
		".js":    "application/javascript; charset=utf-8",
		".mjs":   "application/javascript; charset=utf-8",
		".css":   "text/css; charset=utf-8",
		".json":  "application/json; charset=utf-8",
		".svg":   "image/svg+xml",
		".png":   "image/png",
		".jpg":   "image/jpeg",
		".jpeg":  "image/jpeg",
		".webp":  "image/webp",
		".ico":   "image/x-icon",
		".woff2": "font/woff2",
	}
	for ext, ctype := range types {
		_ = mime.AddExtensionType(ext, ctype)
	}
}

func isCompressible(ext string) bool {
	switch ext {
	case ".html", ".js", ".mjs", ".css", ".svg", ".json":
		return true
	default:
		return false
	}
}

type gzipResponseWriter struct {
	http.ResponseWriter
	gz          *gzip.Writer
	useGzip     bool
	wroteHeader bool
}

func (g *gzipResponseWriter) WriteHeader(status int) {
	if g.wroteHeader {
		return
	}
	g.wroteHeader = true
	if status == http.StatusOK {
		g.Header().Del("Content-Length")
		g.Header().Set("Content-Encoding", "gzip")
		g.Header().Set("Vary", "Accept-Encoding")
		g.useGzip = true
	}
	g.ResponseWriter.WriteHeader(status)
}

func (g *gzipResponseWriter) Write(b []byte) (int, error) {
	if !g.wroteHeader {
		g.WriteHeader(http.StatusOK)
	}
	if !g.useGzip {
		return g.ResponseWriter.Write(b)
	}
	if g.gz == nil {
		g.gz = gzip.NewWriter(g.ResponseWriter)
	}
	return g.gz.Write(b)
}

func (g *gzipResponseWriter) Close() {
	if g.gz != nil {
		_ = g.gz.Close()
	}
}

func runHealthcheck(addr string) int {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		port = "80"
	}
	if host == "" || host == "0.0.0.0" || host == "::" {
		host = "127.0.0.1"
	}
	client := &http.Client{Timeout: 2 * time.Second}
	resp, err := client.Get("http://" + net.JoinHostPort(host, port) + "/healthz")
	if err != nil {
		return 1
	}
	_ = resp.Body.Close()
	if resp.StatusCode == http.StatusOK {
		return 0
	}
	return 1
}

func newHandler(rootDir string) http.Handler {
	absRoot, err := filepath.Abs(rootDir)
	if err != nil {
		log.Fatalf("invalid root dir: %v", err)
	}
	indexFile := filepath.Join(absRoot, "index.html")

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/healthz" {
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("ok\n"))
			return
		}

		cleanPath := path.Clean("/" + r.URL.Path)
		relPath := strings.TrimPrefix(cleanPath, "/")
		target := indexFile
		cacheControl := "no-cache"

		if relPath != "" {
			candidate := filepath.Join(absRoot, filepath.FromSlash(relPath))
			if strings.HasPrefix(candidate, absRoot+string(filepath.Separator)) {
				if info, statErr := os.Stat(candidate); statErr == nil && !info.IsDir() {
					target = candidate
					if strings.HasPrefix(relPath, "assets/") {
						cacheControl = "public, max-age=31536000, immutable"
					}
				}
			}
		}

		ext := strings.ToLower(filepath.Ext(target))
		if ctype := mime.TypeByExtension(ext); ctype != "" {
			w.Header().Set("Content-Type", ctype)
		}
		w.Header().Set("Cache-Control", cacheControl)
		w.Header().Set("Vary", "Accept-Encoding")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "SAMEORIGIN")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")

		if isCompressible(ext) &&
			r.Method != http.MethodHead &&
			r.Header.Get("Range") == "" &&
			strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			gzw := &gzipResponseWriter{ResponseWriter: w}
			defer gzw.Close()
			http.ServeFile(gzw, r, target)
			return
		}

		http.ServeFile(w, r, target)
	})
}

func main() {
	addr := flag.String("addr", ":80", "listen address")
	dir := flag.String("dir", "/www", "static root directory")
	healthcheck := flag.Bool("healthcheck", false, "run healthcheck against local server")
	flag.Parse()

	if *healthcheck {
		os.Exit(runHealthcheck(*addr))
	}

	registerMimeTypes()

	srv := &http.Server{
		Addr:              *addr,
		Handler:           newHandler(*dir),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    64 << 10,
	}

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		<-stop
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(ctx)
	}()

	log.Printf("Serving %s on %s", *dir, *addr)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatalf("server error: %v", err)
	}
}
