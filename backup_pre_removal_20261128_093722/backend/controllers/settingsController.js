import Settings from '../models/Settings.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const getSettingsData = (settings) => ({
  instituteName: settings?.instituteName || 'Educo',
  instituteLogo: settings?.instituteLogo || '',
  landingPageConfig: settings?.landingPageConfig || {},
  themeConfig: settings?.themeConfig || {}
});

export const getSettings = async (req, res) => {
  try {
    const settings = await Settings.findOne().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: getSettingsData(settings)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const instituteName = req.body.instituteName !== undefined ? req.body.instituteName?.trim() : undefined;
    const landingPageConfig = req.body.landingPageConfig;
    const themeConfig = req.body.themeConfig;

    let settings = await Settings.findOne().sort({ createdAt: -1 });

    if (!settings) {
      settings = new Settings({
        instituteName: instituteName || 'Educo',
        landingPageConfig: landingPageConfig || {},
        themeConfig: themeConfig || {}
      });
    } else {
      if (instituteName !== undefined) {
        settings.instituteName = instituteName;
      }
      if (landingPageConfig !== undefined) {
        settings.landingPageConfig = {
          ...(settings.landingPageConfig || {}),
          ...landingPageConfig
        };
        settings.markModified('landingPageConfig');
      }
      if (themeConfig !== undefined) {
        settings.themeConfig = {
          ...(settings.themeConfig || {}),
          ...themeConfig
        };
        settings.markModified('themeConfig');
      }
    }

    await settings.save();

    if (instituteName) {
      try {
        const InstituteCard = (await import('../models/InstituteCard.js')).default;
        const cards = await InstituteCard.find();
        for (const card of cards) {
          let modified = false;
          // If cardholder still holds an old name or WISDOM, update it to current institute name
          if (card.cardHolder && (!card.cardHolder.includes(instituteName.toUpperCase()))) {
            card.cardHolder = `${instituteName.toUpperCase()} INSTITUTE`;
            modified = true;
          }
          if (card.cardLabel && card.cardLabel.toLowerCase().includes('operating')) {
            card.cardLabel = `${instituteName} Primary Operating Card`;
            modified = true;
          }
          if (modified) await card.save();
        }
      } catch (cardErr) {
        console.error('Failed to update institute card names with new branding:', cardErr);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Institute settings updated successfully',
      data: getSettingsData(settings)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const uploadInstituteLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No logo file provided'
      });
    }

    const instituteLogo = `/uploads/${req.file.filename}`;
    let settings = await Settings.findOne().sort({ createdAt: -1 });

    if (settings?.instituteLogo?.startsWith('/uploads/')) {
      const oldLogoPath = path.join(__dirname, '..', settings.instituteLogo);
      if (fs.existsSync(oldLogoPath)) {
        fs.unlinkSync(oldLogoPath);
      }
    }

    if (settings) {
      settings.instituteLogo = instituteLogo;
      await settings.save();
    } else {
      settings = await Settings.create({ instituteLogo });
    }

    res.status(200).json({
      success: true,
      message: 'Institute logo updated successfully',
      data: getSettingsData(settings)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const uploadLandingImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded'
      });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      imageUrl
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
