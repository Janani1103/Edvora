import InstituteCard from '../models/InstituteCard.js';

// Seed default cards if database is empty
const defaultSeedCards = [
  {
    cardLabel: 'Educo Primary Operating Card',
    bankName: 'Commercial Bank of Ceylon',
    cardType: 'Visa',
    cardLast4: '4242',
    cardHolder: 'EDUCO INSTITUTE',
    expiry: '09/28',
    cardColor: 'blue',
    isDefault: true
  },
  {
    cardLabel: 'Facility & Utilities Card',
    bankName: 'Sampath Bank',
    cardType: 'MasterCard',
    cardLast4: '8821',
    cardHolder: 'EDUCO INSTITUTE OF HIGHER EDUCATION',
    expiry: '11/27',
    cardColor: 'navy',
    isDefault: false
  },
  {
    cardLabel: 'Campus Maintenance Card',
    bankName: 'Hatton National Bank (HNB)',
    cardType: 'Visa',
    cardLast4: '6105',
    cardHolder: 'EDUCO OPERATIONS',
    expiry: '05/29',
    cardColor: 'emerald',
    isDefault: false
  }
];

export const listCards = async (req, res) => {
  try {
    let cards = await InstituteCard.find().sort({ isDefault: -1, createdAt: 1 });
    if (cards.length === 0) {
      let instName = 'Educo';
      try {
        const Settings = (await import('../models/Settings.js')).default;
        const s = await Settings.findOne().sort({ createdAt: -1 });
        if (s?.instituteName) instName = s.instituteName.trim();
      } catch (e) {}

      const dynamicSeeds = defaultSeedCards.map(c => ({
        ...c,
        cardLabel: c.cardLabel.replace(/Educo/g, instName),
        cardHolder: c.cardHolder.replace(/EDUCO/g, instName.toUpperCase())
      }));
      cards = await InstituteCard.insertMany(dynamicSeeds);
    }
    res.json({ success: true, data: cards });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createCard = async (req, res) => {
  try {
    const { cardLabel, bankName, cardType, cardNumber, cardLast4, cardHolder, expiry, cardColor, isDefault } = req.body;

    if (!cardLabel || !bankName) {
      return res.status(400).json({ success: false, message: 'Card Label and Bank Name are required' });
    }

    let computedLast4 = cardLast4;
    if (!computedLast4 && cardNumber) {
      const cleanNum = cardNumber.replace(/\D/g, '');
      computedLast4 = cleanNum.slice(-4);
    }
    if (!computedLast4) {
      computedLast4 = '0000';
    }

    if (isDefault) {
      await InstituteCard.updateMany({}, { isDefault: false });
    }

    const card = await InstituteCard.create({
      cardLabel: cardLabel.trim(),
      bankName: bankName.trim(),
      cardType: cardType || 'Visa',
      cardNumber: cardNumber ? `•••• •••• •••• ${computedLast4}` : '',
      cardLast4: String(computedLast4).slice(-4),
      cardHolder: cardHolder ? cardHolder.trim().toUpperCase() : 'EDUCO INSTITUTE',
      expiry: expiry ? expiry.trim() : '12/28',
      cardColor: cardColor || 'blue',
      isDefault: Boolean(isDefault),
      createdBy: req.user?._id
    });

    res.status(201).json({ success: true, data: card, message: 'Institute card added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateCard = async (req, res) => {
  try {
    const { id } = req.params;
    const { cardLabel, bankName, cardType, cardLast4, cardHolder, expiry, cardColor, isDefault } = req.body;

    if (isDefault) {
      await InstituteCard.updateMany({ _id: { $ne: id } }, { isDefault: false });
    }

    const card = await InstituteCard.findByIdAndUpdate(
      id,
      {
        ...(cardLabel && { cardLabel: cardLabel.trim() }),
        ...(bankName && { bankName: bankName.trim() }),
        ...(cardType && { cardType }),
        ...(cardLast4 && { cardLast4: String(cardLast4).slice(-4) }),
        ...(cardHolder && { cardHolder: cardHolder.trim().toUpperCase() }),
        ...(expiry && { expiry: expiry.trim() }),
        ...(cardColor && { cardColor }),
        ...(isDefault !== undefined && { isDefault })
      },
      { new: true }
    );

    if (!card) {
      return res.status(404).json({ success: false, message: 'Card not found' });
    }

    res.json({ success: true, data: card, message: 'Institute card updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteCard = async (req, res) => {
  try {
    const { id } = req.params;
    const card = await InstituteCard.findByIdAndDelete(id);
    if (!card) {
      return res.status(404).json({ success: false, message: 'Card not found' });
    }
    res.json({ success: true, message: 'Institute card deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
