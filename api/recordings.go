package main

import (
	"errors"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
)

// Only the name of a file: no slash and no extra dot, so that a request never leaves the folder.
var recordingName = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,63}(\.(?:opus|ogg|m4a|mp3))$`)

var recordingType = map[string]string{
	".opus": "audio/ogg",
	".ogg":  "audio/ogg",
	".m4a":  "audio/mp4",
	".mp3":  "audio/mpeg",
}

// recording delivers the audio of a song to the accounts that have access.
func (a *API) recording(w http.ResponseWriter, r *http.Request, c Account) error {
	var allowed bool
	if err := a.db.QueryRow(r.Context(), "SELECT hears_recordings FROM accounts WHERE id = $1", c.ID).Scan(&allowed); err != nil {
		return err
	}
	if !allowed {
		return failure{http.StatusForbidden, "access", "This account has no access to the recordings."}
	}
	missing := failure{http.StatusNotFound, "recording", "This recording is not on the server."}
	name := r.PathValue("file")
	m := recordingName.FindStringSubmatch(name)
	if m == nil {
		return missing
	}
	f, err := os.Open(filepath.Join(a.recordings, name))
	if errors.Is(err, fs.ErrNotExist) {
		return missing
	}
	if err != nil {
		return err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return err
	}
	w.Header().Set("Content-Type", recordingType[m[1]])
	// The address the app asks for changes when the file changes. "private": the CDN in front keeps no copy.
	w.Header().Set("Cache-Control", "private, max-age=2592000")
	http.ServeContent(w, r, name, info.ModTime(), f)
	return nil
}
