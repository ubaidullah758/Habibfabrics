export interface MeasurementFieldDef {
  key: string;
  label: string;
  urduScript: string;
  placeholder?: string;
  defaultValue?: string;
  quickOptions?: { label: string; urdu: string; value: string }[];
}

export interface GarmentSectionDef {
  id: string;
  title: string;
  fields: MeasurementFieldDef[];
}

export interface GarmentTemplate {
  id: string;
  name: string;
  urduName: string;
  isImplemented: boolean;
  sections: GarmentSectionDef[];
}

export const GARMENT_TEMPLATES: GarmentTemplate[] = [
  {
    id: 'shalwar-kameez',
    name: 'Shalwar Kameez',
    urduName: 'شلوار قمیض',
    isImplemented: true,
    sections: [
      {
        id: 'kameez',
        title: 'Kameez (قمیض)',
        fields: [
          { key: 'kameezLength', label: 'Kameez Length', urduScript: 'لمبائی قمیض', placeholder: '40.0' },
          { key: 'sleeveLength', label: 'Sleeve (Aasteen)', urduScript: 'آستین', placeholder: '24.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.5' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلا', placeholder: '15.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '42.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '38.0' },
          { key: 'daman', label: 'Ghera', urduScript: 'گھیرا', placeholder: '24.0' },
        ],
      },
      {
        id: 'shalwar',
        title: 'Shalwar (شلوار)',
        fields: [
          { key: 'shalwarLength', label: 'Shalwar Length', urduScript: 'شلوار لمبائی', placeholder: '39.0' },
          {
            key: 'shalwarHip',
            label: 'Shalwar Ghera / Chaurai',
            urduScript: 'شلوار گھیرا / چوڑائی',
            placeholder: 'فل / 26',
            quickOptions: [
              { label: 'Full', urdu: 'فل', value: 'فل' },
              { label: '24"', urdu: '24', value: '24' },
              { label: '26"', urdu: '26', value: '26' },
              { label: '28"', urdu: '28', value: '28' },
            ],
          },
          { key: 'bottom', label: 'Paincha', urduScript: 'پائنچہ', placeholder: '8.5' },
        ],
      },
    ],
  },
  {
    id: 'kurta-pajama',
    name: 'Kurta Pajama',
    urduName: 'کُرتا پاجامہ',
    isImplemented: true,
    sections: [
      {
        id: 'kurta',
        title: 'Kurta (کُرتا)',
        fields: [
          { key: 'kurtaLength', label: 'Kurta Length', urduScript: 'لمبائی کُرتا', placeholder: '41.0' },
          { key: 'sleeveLength', label: 'Sleeve (Aasteen)', urduScript: 'آستین', placeholder: '24.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.5' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلا', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '42.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '39.0' },
          { key: 'daman', label: 'Ghera', urduScript: 'گھیرا', placeholder: '25.0' },
        ],
      },
      {
        id: 'pajama',
        title: 'Pajama / Shalwar (پاجامہ / شلوار)',
        fields: [
          { key: 'pajamaLength', label: 'Pajama Length', urduScript: 'پاجامہ لمبائی', placeholder: '39.0' },
          {
            key: 'shalwarHip',
            label: 'Ghera / Chaurai',
            urduScript: 'گھیرا / چوڑائی',
            placeholder: 'فل / 24',
            quickOptions: [
              { label: 'Full', urdu: 'فل', value: 'فل' },
              { label: '22"', urdu: '22', value: '22' },
              { label: '24"', urdu: '24', value: '24' },
            ],
          },
          { key: 'bottom', label: 'Paincha', urduScript: 'پائنچہ', placeholder: '7.5' },
          { key: 'pajamaInseam', label: 'Inseam / Asan', urduScript: 'آسن', placeholder: '24.0' },
          { key: 'thigh', label: 'Thigh', urduScript: 'ران', placeholder: '24.0' },
        ],
      },
    ],
  },
  {
    id: 'waistcoat',
    name: 'Waistcoat',
    urduName: 'واسکٹ',
    isImplemented: true,
    sections: [
      {
        id: 'waistcoat',
        title: 'Waistcoat (واسکٹ)',
        fields: [
          { key: 'waistcoatLength', label: 'Length', urduScript: 'لمبائی واسکٹ', placeholder: '27.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '17.5' },
          { key: 'neck', label: 'Ban / Neck', urduScript: 'بین / گلا', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '37.0' },
          { key: 'hip', label: 'Ghera / Hip', urduScript: 'گھیرا / ہپ', placeholder: '41.0' },
          { key: 'crossBack', label: 'Cross Back', urduScript: 'پشت / بیک', placeholder: '16.5' },
        ],
      },
    ],
  },
  {
    id: 'coat-suit',
    name: 'Suit / Coat',
    urduName: 'کوٹ / سوٹ',
    isImplemented: true,
    sections: [
      {
        id: 'coat',
        title: 'Coat / Blazer (کوٹ / بلیزر)',
        fields: [
          { key: 'coatLength', label: 'Coat Length', urduScript: 'کوٹ لمبائی', placeholder: '30.0' },
          { key: 'sleeveLength', label: 'Sleeve (Aasteen)', urduScript: 'آستین', placeholder: '25.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '41.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '37.5' },
          { key: 'crossBack', label: 'Cross Back', urduScript: 'پشت / بیک', placeholder: '17.5' },
          { key: 'bicep', label: 'Bicep', urduScript: 'ڈولہ', placeholder: '14.5' },
        ],
      },
      {
        id: 'suit-trouser',
        title: 'Suit Trouser (پتلون)',
        fields: [
          { key: 'trouserLength', label: 'Length', urduScript: 'لمبائی', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '34.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', placeholder: '40.0' },
          { key: 'bottom', label: 'Bottom', urduScript: 'پائنچہ / باٹم', placeholder: '15.0' },
          { key: 'thigh', label: 'Thigh', urduScript: 'ران', placeholder: '24.0' },
        ],
      },
    ],
  },
  {
    id: 'prince-coat',
    name: 'Prince Coat',
    urduName: 'پرنس کوٹ',
    isImplemented: true,
    sections: [
      {
        id: 'prince-coat',
        title: 'Prince Coat (پرنس کوٹ)',
        fields: [
          { key: 'coatLength', label: 'Coat Length', urduScript: 'لمبائی پرنس کوٹ', placeholder: '30.5' },
          { key: 'sleeveLength', label: 'Sleeve (Aasteen)', urduScript: 'آستین', placeholder: '24.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.0' },
          { key: 'collar', label: 'Collar / Ban', urduScript: 'بین / گلا', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '40.5' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '37.0' },
          { key: 'hip', label: 'Hip / Ghera', urduScript: 'گھیرا / ہپ', placeholder: '41.5' },
          { key: 'crossBack', label: 'Cross Back', urduScript: 'پشت / بیک', placeholder: '17.0' },
        ],
      },
    ],
  },
  {
    id: 'sherwani',
    name: 'Sherwani',
    urduName: 'شیروانی',
    isImplemented: true,
    sections: [
      {
        id: 'sherwani',
        title: 'Sherwani (شیروانی)',
        fields: [
          { key: 'sherwaniLength', label: 'Length', urduScript: 'لمبائی شیروانی', placeholder: '42.0' },
          { key: 'sleeveLength', label: 'Sleeve (Aasteen)', urduScript: 'آستین', placeholder: '25.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.5' },
          { key: 'collarBan', label: 'Collar / Ban', urduScript: 'بین / گلا', placeholder: '16.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '41.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '37.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', placeholder: '42.0' },
          { key: 'armhole', label: 'Armhole', urduScript: 'موڈھا', placeholder: '10.0' },
        ],
      },
      {
        id: 'churidar',
        title: 'Churidar Pajama (چوڑیدار پاجامہ)',
        fields: [
          { key: 'pajamaLength', label: 'Length', urduScript: 'لمبائی (مع چن)', placeholder: '48.0' },
          { key: 'bottom', label: 'Bottom', urduScript: 'پائنچہ', placeholder: '6.5' },
          { key: 'inseam', label: 'Inseam', urduScript: 'آسن', placeholder: '24.0' },
          { key: 'calf', label: 'Calf', urduScript: 'پنڈلی', placeholder: '14.0' },
        ],
      },
    ],
  },
  {
    id: 'shirt',
    name: 'Formal Shirt',
    urduName: 'فارمل شرٹ',
    isImplemented: true,
    sections: [
      {
        id: 'shirt',
        title: 'Formal Shirt (قمیض / شرٹ)',
        fields: [
          { key: 'shirtLength', label: 'Length', urduScript: 'لمبائی', placeholder: '30.0' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین', placeholder: '24.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرہ', placeholder: '18.0' },
          { key: 'collar', label: 'Collar Size', urduScript: 'کالر سائز', placeholder: '15.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '36.0' },
          { key: 'cuff', label: 'Cuff Size', urduScript: 'کف سائز', placeholder: '9.0' },
          { key: 'armhole', label: 'Armhole', urduScript: 'موڈھا', placeholder: '9.0' },
        ],
      },
    ],
  },
  {
    id: 'trouser',
    name: 'Trouser / Pant',
    urduName: 'پینٹ / ٹراؤزر',
    isImplemented: true,
    sections: [
      {
        id: 'trouser',
        title: 'Trouser / Pant (پتلون / پینٹ)',
        fields: [
          { key: 'trouserLength', label: 'Outseam Length', urduScript: 'لمبائی', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', placeholder: '34.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', placeholder: '40.0' },
          { key: 'bottom', label: 'Bottom / Opening', urduScript: 'پائنچہ / باٹم', placeholder: '14.5' },
          { key: 'inseam', label: 'Inseam / Asan', urduScript: 'آسن', placeholder: '26.0' },
          { key: 'thigh', label: 'Thigh', urduScript: 'ران', placeholder: '24.0' },
          { key: 'knee', label: 'Knee', urduScript: 'گھٹنہ', placeholder: '18.0' },
        ],
      },
    ],
  },
];
