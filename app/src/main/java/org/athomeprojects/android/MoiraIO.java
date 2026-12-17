package org.athomeprojects.android;

import java.io.File;
import java.net.URL;

import org.athomeprojects.base.BaseIO;

/**
 * Resolves Moira's data file names against the app's private data directory.
 */
public class MoiraIO extends BaseIO {
    private final File root;

    public MoiraIO(String rootPath) {
        root = new File(rootPath);
    }

    @Override
    public String getFileName(String file_name) {
        if (file_name == null)
            return null;
        File f = new File(file_name);
        if (f.isAbsolute())
            return file_name;
        return new File(root, file_name).getAbsolutePath();
    }

    @Override
    public URL getURL(String file_name) {
        try {
            return new File(getFileName(file_name)).toURI().toURL();
        } catch (Exception e) {
            return null;
        }
    }
}
