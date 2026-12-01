import mongoose from 'mongoose';

// Singleton-style collection: there will only ever be one document here,
// holding institute-wide branding (name + logo) shown across the admin portal.
const settingsSchema = new mongoose.Schema({
  instituteName: {
    type: String,
    trim: true,
    default: 'Educo'
  },
  instituteLogo: {
    type: String,
    default: ''
  },
  landingPageConfig: {
    type: Object,
    default: {}
  },
  themeConfig: {
    type: Object,
    default: {}
  }
}, {
  timestamps: true
});

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;