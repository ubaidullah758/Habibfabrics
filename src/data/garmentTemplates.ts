export interface SelectOptionDef {
  value: string;
  label: string;
  urdu: string;
  roman?: string;
}

export interface MeasurementFieldDef {
  key: string;
  label: string;
  urduScript: string;
  roman?: string;
  placeholder?: string;
  defaultValue?: string;
  fieldType?: 'text' | 'select' | 'patti-inline' | 'cuff-inline' | 'gala-inline' | 'button-inline' | 'stud-inline';
  selectOptions?: SelectOptionDef[];
  customInputKey?: string;
  customInputShowWhen?: string;
  customInputPlaceholder?: string;
  customInputPlaceholderUrdu?: string;
  customInputPlaceholderRoman?: string;
  quickOptions?: { label: string; urdu: string; value: string }[];
}

export interface StyleCheckboxDef {
  key: string;
  label: string;
  urdu: string;
  roman?: string;
  columnGroup?: 'inner' | 'outer';
}

export interface GarmentSectionDef {
  id: string;
  title: string;
  titleRoman?: string;
  fields: MeasurementFieldDef[];
}

export interface GarmentTemplate {
  id: string;
  name: string;
  urduName: string;
  romanName?: string;
  entryTitleUrdu?: string;
  entryTitleEng?: string;
  entryTitleRoman?: string;
  hasExtra?: boolean;
  isImplemented: boolean;
  sections: GarmentSectionDef[];
  styleCheckboxes?: StyleCheckboxDef[];
  styleFields?: MeasurementFieldDef[];
}

export const BAN_COLLAR_OPTIONS: SelectOptionDef[] = [
  { value: 'Half Ban', label: 'Half Ban', urdu: 'ہاف بین', roman: 'Half Ban' },
  { value: 'Full Ban', label: 'Full Ban', urdu: 'فل بین', roman: 'Full Ban' },
  { value: 'Gol Ban', label: 'Gol Ban', urdu: 'گول بین', roman: 'Gol Ban' },
  { value: 'Choras Ban', label: 'Choras Ban', urdu: 'چورس بین', roman: 'Choras Ban' },
  { value: 'Collar', label: 'Collar', urdu: 'کالر', roman: 'Collar' },
];

export const CUFF_SIZE_OPTIONS: SelectOptionDef[] = [
  { value: '8.50', label: '8.50', urdu: '8.50' },
  { value: '9.00', label: '9.00', urdu: '9.00' },
  { value: '9.25', label: '9.25', urdu: '9.25' },
  { value: '9.50', label: '9.50', urdu: '9.50' },
  { value: '9.75', label: '9.75', urdu: '9.75' },
  { value: '10.00', label: '10.00', urdu: '10.00' },
  { value: '10.50', label: '10.50', urdu: '10.50' },
];

export const SADA_AASTEEN_OPTIONS: SelectOptionDef[] = [
  { value: 'Sada Aasteen', label: 'Simple Sleeve', urdu: 'سادہ آستین', roman: 'Sada Aasteen' },
  { value: 'Gol Aasteen', label: 'Round Sleeve', urdu: 'گول آستین', roman: 'Gol Aasteen' },
  { value: 'Cuff Fit', label: 'Cuff Fit', urdu: 'کف فٹ', roman: 'Cuff Fit' },
  { value: 'Cuff Dabota', label: 'Cuff Dabota', urdu: 'کف ڈبوٹا', roman: 'Cuff Dabota' },
];

export const SHALWAR_GHERA_OPTIONS: SelectOptionDef[] = [
  { value: 'فل', label: 'Full', urdu: 'فل', roman: 'Full' },
  { value: '20', label: '20', urdu: '20' },
  { value: '21', label: '21', urdu: '21' },
  { value: '22', label: '22', urdu: '22' },
  { value: '23', label: '23', urdu: '23' },
  { value: '24', label: '24', urdu: '24' },
  { value: '25', label: '25', urdu: '25' },
  { value: '26', label: '26', urdu: '26' },
  { value: '27', label: '27', urdu: '27' },
  { value: '28', label: '28', urdu: '28' },
];

export const CUFF_TIP_OPTIONS: SelectOptionDef[] = [
  { value: 'Cuff Choras', label: 'Choras', urdu: 'چورس', roman: 'Choras' },
  { value: 'Cuff Gol', label: 'Gol', urdu: 'گول', roman: 'Gol' },
  { value: 'Cuff Cut', label: 'Cut', urdu: 'کٹ', roman: 'Cut' },
];

export const CUFF_FIT_OPTIONS: SelectOptionDef[] = [
  { value: 'Fit', label: 'Fit', urdu: 'فٹ', roman: 'Fit' },
  { value: 'Dabota', label: 'Dabota', urdu: 'ڈبوٹا', roman: 'Dabota' },
];

export const STUD_CHECKBOX_OPTIONS = [
  { key: 'studDoubleStud', label: 'Double Stud', urdu: 'ڈبل سٹڈ', roman: 'Double Stud' },
  { key: 'studStudKaaj', label: 'Stud Kaaj', urdu: 'سٹڈ کاج', roman: 'Stud Kaaj' },
  { key: 'studChakpatiKaaj', label: 'Chakpati Kaaj', urdu: 'چاک پٹی کاج', roman: 'Chakpati Kaaj' },
] as const;

export const PATTI_SIZE_OPTIONS: SelectOptionDef[] = [
  { value: '0.75', label: '0.75', urdu: '0.75' },
  { value: '1', label: '1', urdu: '1' },
  { value: '1.25', label: '1.25', urdu: '1.25' },
  { value: '1.50', label: '1.50', urdu: '1.50' },
  { value: '1.75', label: '1.75', urdu: '1.75' },
  { value: '2', label: '2', urdu: '2' },
];

export const PATTI_LENGTH_OPTIONS: SelectOptionDef[] = [
  { value: '11', label: '11', urdu: '11' },
  { value: '11.5', label: '11.5', urdu: '11.5' },
  { value: '12', label: '12', urdu: '12' },
  { value: '12.5', label: '12.5', urdu: '12.5' },
  { value: '13', label: '13', urdu: '13' },
  { value: '13.5', label: '13.5', urdu: '13.5' },
  { value: '14', label: '14', urdu: '14' },
  { value: '14.5', label: '14.5', urdu: '14.5' },
  { value: '15', label: '15', urdu: '15' },
  { value: '15.5', label: '15.5', urdu: '15.5' },
  { value: '16', label: '16', urdu: '16' },
];

export const CUFF_WIDTH_OPTIONS: SelectOptionDef[] = [
  { value: '2', label: '2', urdu: '2' },
  { value: '2.25', label: '2.25', urdu: '2.25' },
  { value: '2.50', label: '2.50', urdu: '2.50' },
  { value: '2.75', label: '2.75', urdu: '2.75' },
  { value: '3', label: '3', urdu: '3' },
  { value: '3.25', label: '3.25', urdu: '3.25' },
];

export const PATTI_STYLE_OPTIONS: SelectOptionDef[] = [
  { value: 'Sada Patti', label: 'Simple Patti', urdu: 'سادہ پٹی', roman: 'Sada Patti' },
  { value: 'Nokdar Patti', label: 'Pointed Patti', urdu: 'نوکدار پٹی', roman: 'Nokdar Patti' },
];

export const SILAI_STYLE_OPTIONS: SelectOptionDef[] = [
  { value: 'Sada Silai', label: 'Simple Stitch', urdu: 'سادہ سلائی', roman: 'Sada Silai' },
  { value: 'Double Silai', label: 'Double Stitch', urdu: 'ڈبل سلائی', roman: 'Double Silai' },
  { value: 'Chamak Tar Single Silai', label: 'Chamak Tar Single', urdu: 'چمک تار سنگل سلائی', roman: 'Chamak Tar Single Silai' },
  { value: 'Chamak Tar Double Silai', label: 'Chamak Tar Double', urdu: 'چمک تار ڈبل سلائی', roman: 'Chamak Tar Double Silai' },
  { value: 'Other', label: 'Other', urdu: 'دیگر', roman: 'Other' },
];

export const BUTTON_STYLE_OPTIONS: SelectOptionDef[] = [
  { value: 'Sada Button', label: 'Simple Button', urdu: 'سادہ بٹن', roman: 'Sada Button' },
  { value: 'Fancy Button', label: 'Fancy Button', urdu: 'فینسی بٹن', roman: 'Fancy Button' },
  { value: 'Metal Button', label: 'Metal Button', urdu: 'میٹل بٹن', roman: 'Metal Button' },
  { value: 'Fancy Ring Button', label: 'Fancy Ring Button', urdu: 'فینسی رنگ بٹن', roman: 'Fancy Ring Button' },
  { value: 'Other', label: 'Other', urdu: 'دیگر', roman: 'Other' },
];

export const MOZA_OPTIONS: SelectOptionDef[] = [
  { value: '8', label: '8', urdu: '8' },
  { value: '8.5', label: '8.5', urdu: '8.5' },
  { value: '9', label: '9', urdu: '9' },
  { value: '9.5', label: '9.5', urdu: '9.5' },
  { value: '10', label: '10', urdu: '10' },
  { value: '10.5', label: '10.5', urdu: '10.5' },
  { value: '11', label: '11', urdu: '11' },
  { value: '11.5', label: '11.5', urdu: '11.5' },
  { value: '12', label: '12', urdu: '12' },
];

const KAMEEZ_STYLE_FIELDS: MeasurementFieldDef[] = [
  {
    key: 'buttonCount',
    label: 'Button',
    urduScript: 'بٹن',
    roman: 'Button',
    fieldType: 'button-inline',
    selectOptions: BUTTON_STYLE_OPTIONS,
  },
  {
    key: 'cuffTip',
    label: 'Cuff',
    urduScript: 'کف',
    roman: 'Cuff',
    fieldType: 'cuff-inline',
    selectOptions: CUFF_TIP_OPTIONS,
  },
  {
    key: 'studStyle',
    label: 'Stud',
    urduScript: 'سٹڈ',
    roman: 'Stud',
    fieldType: 'stud-inline',
  },
  {
    key: 'banType',
    label: 'Neck Design',
    urduScript: 'گلہ ڈیزائن',
    roman: 'Gala Design',
    fieldType: 'gala-inline',
    selectOptions: BAN_COLLAR_OPTIONS,
  },
  {
    key: 'pattiStyle',
    label: 'Patti',
    urduScript: 'پٹی',
    roman: 'Patti',
    fieldType: 'patti-inline',
    selectOptions: PATTI_STYLE_OPTIONS,
  },
  {
    key: 'silaiStyle',
    label: 'Stitching',
    urduScript: 'سلائی',
    roman: 'Silai',
    fieldType: 'select',
    selectOptions: SILAI_STYLE_OPTIONS,
    customInputKey: 'silaiCustom',
    customInputShowWhen: 'Other',
    customInputPlaceholder: 'Write stitching details...',
    customInputPlaceholderUrdu: 'سلائی کی تفصیل لکھیں...',
    customInputPlaceholderRoman: 'Silai ki tafseel likhein...',
  },
  {
    key: 'moza',
    label: 'Moda',
    urduScript: 'موڈا',
    roman: 'Moda',
  },
];

const KAMEEZ_STYLE_CHECKBOXES: StyleCheckboxDef[] = [
  { key: 'chkFrontPocket', label: 'Front Pocket', urdu: 'سامنے پاکٹ', roman: 'Samne Pocket', columnGroup: 'inner' },
  { key: 'chkSidePocket1', label: 'Side Pocket 1', urdu: 'سائیڈ پاکٹ 1', roman: 'Side Pocket 1', columnGroup: 'inner' },
  { key: 'chkSidePocket2', label: 'Side Pocket 2', urdu: 'سائیڈ پاکٹ 2', roman: 'Side Pocket 2', columnGroup: 'inner' },
  { key: 'chkShalwarPocket', label: 'Shalwar Pocket', urdu: 'شلوار پاکٹ', roman: 'Shalwar Pocket', columnGroup: 'outer' },
  { key: 'chkWithoutPleat', label: 'Without Pleat', urdu: 'بغیر پلیٹ', roman: 'Baghair Plate', columnGroup: 'outer' },
  { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'outer' },
  { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'outer' },
  { key: 'chkStraightDaman', label: 'Choras Daman', urdu: 'دامن چورس', roman: 'Daman Choras', columnGroup: 'outer' },
  { key: 'chkRoundDaman', label: 'Round Daman', urdu: 'دامن گول', roman: 'Daman Gol', columnGroup: 'outer' },
];

const PANT_STYLE_CHECKBOXES: StyleCheckboxDef[] = [
  { key: 'chkPlate1', label: '1 Pleat', urdu: 'پلیٹ 1', roman: 'Plate 1', columnGroup: 'inner' },
  { key: 'chkPlate2', label: '2 Pleats', urdu: 'پلیٹ 2', roman: 'Plate 2', columnGroup: 'inner' },
  { key: 'chkWithoutPleat', label: 'Without Pleat', urdu: 'بغیر پلیٹ', roman: 'Baghair Plate', columnGroup: 'inner' },
  { key: 'chkStraightPocket', label: 'Straight Pocket', urdu: 'سیدھی پاکٹ', roman: 'Seedhi Pocket', columnGroup: 'inner' },
  { key: 'chkBackPocket1', label: 'Back Pocket 1', urdu: 'بیک پاکٹ 1', roman: 'Back Pocket 1', columnGroup: 'inner' },
  { key: 'chkBackPocket2', label: 'Back Pocket 2', urdu: 'بیک پاکٹ 2', roman: 'Back Pocket 2', columnGroup: 'outer' },
  { key: 'chkCrossPocket', label: 'Cross Pocket', urdu: 'کراس پاکٹ', roman: 'Cross Pocket', columnGroup: 'outer' },
  { key: 'chkPlainPancha', label: 'Plain Pancha', urdu: 'پلین پانچہ', roman: 'Plain Paincha', columnGroup: 'outer' },
  { key: 'chkTurnPancha', label: 'Turn-up Pancha', urdu: 'ٹرن پانچہ', roman: 'Turn Paincha', columnGroup: 'outer' },
];

const COAT_STYLE_CHECKBOXES: StyleCheckboxDef[] = [
  { key: 'chkSingleBreast', label: 'Single Breast', urdu: 'سنگل بریسٹ', roman: 'Single Breast', columnGroup: 'inner' },
  { key: 'chkDoubleBreast', label: 'Double Breast', urdu: 'ڈبل بریسٹ', roman: 'Double Breast', columnGroup: 'inner' },
  { key: 'chk2Buttonhole', label: '2 Buttonholes', urdu: '2 کاج', roman: '2 Kaaj', columnGroup: 'inner' },
  { key: 'chk3Buttonhole', label: '3 Buttonholes', urdu: '3 کاج', roman: '3 Kaaj', columnGroup: 'inner' },
  { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'inner' },
  { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'inner' },
  { key: 'chkSingleVent', label: 'Single Vent', urdu: 'سنگل چاک', roman: 'Single Chaak', columnGroup: 'outer' },
  { key: 'chkDoubleVent', label: 'Double Vent', urdu: 'ڈبل چاک', roman: 'Double Chaak', columnGroup: 'outer' },
  { key: 'chkNoVent', label: 'No Vent', urdu: 'بغیر چاک', roman: 'Baghair Chaak', columnGroup: 'outer' },
  { key: 'chkSquareHem', label: 'Square Hem', urdu: 'دامن چورس', roman: 'Daman Choras', columnGroup: 'outer' },
  { key: 'chkRoundHem', label: 'Round Hem', urdu: 'دامن گول', roman: 'Daman Gol', columnGroup: 'outer' },
];

const WAISTCOAT_STYLE_CHECKBOXES: StyleCheckboxDef[] = [
  { key: 'chkRoundNeck', label: 'Round Neck', urdu: 'گول گلہ', roman: 'Gol Gala', columnGroup: 'inner' },
  { key: 'chkVNeck', label: 'V-Neck', urdu: 'وی گلہ', roman: 'V-Gala', columnGroup: 'inner' },
  { key: 'chkClosedNeck', label: 'Band / Closed Neck', urdu: 'گلہ بند', roman: 'Gala Band', columnGroup: 'inner' },
  { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'inner' },
  { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'inner' },
  { key: 'chkWithoutSlit', label: 'Without Slit', urdu: 'بغیر درز', roman: 'Baghair Darz', columnGroup: 'outer' },
  { key: 'chkWithSlit', label: 'With Slit', urdu: 'درز', roman: 'Darz', columnGroup: 'outer' },
];

export const GARMENT_TEMPLATES: GarmentTemplate[] = [
  {
    id: 'shalwar-kameez',
    name: 'Shalwar Kameez',
    urduName: 'شلوار قمیض',
    romanName: 'Shalwar Kameez',
    entryTitleUrdu: 'شلوار قمیض اندراج',
    entryTitleEng: 'Shalwar Kameez Measurements',
    entryTitleRoman: 'Shalwar Kameez Naap Indraj',
    isImplemented: true,
    styleCheckboxes: KAMEEZ_STYLE_CHECKBOXES,
    styleFields: KAMEEZ_STYLE_FIELDS,
    sections: [
      {
        id: 'kameez',
        title: 'Kameez / Shirt (قمیض شرٹ)',
        titleRoman: 'Kameez / Shirt',
        fields: [
          { key: 'kameezLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai' },
          {
            key: 'sadaAasteen',
            label: 'Sleeve Design',
            urduScript: 'آستین ڈیزائن',
            roman: 'Aasteen Design',
            fieldType: 'select',
            selectOptions: SADA_AASTEEN_OPTIONS,
          },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'collarSize', label: 'Collar', urduScript: 'کالر', roman: 'Collar' },
          { key: 'banSize', label: 'Ban', urduScript: 'بین', roman: 'Ban' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'daman', label: 'Ghera', urduScript: 'گھیرا', roman: 'Ghera' },
        ],
      },
      {
        id: 'shalwar',
        title: 'Shalwar (شلوار)',
        titleRoman: 'Shalwar',
        fields: [
          { key: 'shalwarLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پانچہ', roman: 'Paincha' },
          { key: 'pajamaInseam', label: 'Asan', urduScript: 'آسن', roman: 'Asan' },
          { key: 'shalwarHip', label: 'Shalwar Ghera', urduScript: 'شلوار گھیرا', roman: 'Shalwar Ghera' },
        ],
      },
    ],
  },
  {
    id: 'trouser',
    name: 'Trouser / Pant',
    urduName: 'پینٹ',
    romanName: 'Pant / Trouser',
    entryTitleUrdu: 'پینٹ اندراج',
    entryTitleEng: 'Pant Measurements',
    entryTitleRoman: 'Pant Naap Indraj',
    hasExtra: false,
    isImplemented: true,
    styleCheckboxes: PANT_STYLE_CHECKBOXES,
    sections: [
      {
        id: 'trouser',
        title: 'Pant (پینٹ)',
        titleRoman: 'Pant',
        fields: [
          { key: 'trouserLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip' },
          { key: 'bottom', label: 'Pancha', urduScript: 'پانچہ', roman: 'Paincha' },
        ],
      },
    ],
  },
  {
    id: 'coat-suit',
    name: 'Suit / Coat',
    urduName: 'کوٹ',
    romanName: 'Coat Suit',
    entryTitleUrdu: 'کوٹ اندراج',
    entryTitleEng: 'Coat Measurements',
    entryTitleRoman: 'Coat Naap Indraj',
    isImplemented: true,
    styleCheckboxes: COAT_STYLE_CHECKBOXES,
    sections: [
      {
        id: 'coat',
        title: 'Coat (کوٹ)',
        titleRoman: 'Coat',
        fields: [
          { key: 'coatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip' },
        ],
      },
    ],
  },
  {
    id: 'waistcoat',
    name: 'Waistcoat',
    urduName: 'واسکٹ',
    romanName: 'Waistcoat',
    entryTitleUrdu: 'واسکٹ اندراج',
    entryTitleEng: 'Waistcoat Measurements',
    entryTitleRoman: 'Waistcoat Naap Indraj',
    isImplemented: true,
    styleCheckboxes: WAISTCOAT_STYLE_CHECKBOXES,
    sections: [
      {
        id: 'waistcoat',
        title: 'Waistcoat (واسکٹ)',
        titleRoman: 'Waistcoat',
        fields: [
          { key: 'waistcoatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلہ', roman: 'Gala' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip' },
        ],
      },
    ],
  },
  {
    id: 'kurta-pajama',
    name: 'Kurta Pajama',
    urduName: 'کُرتا پاجامہ',
    romanName: 'Kurta Pajama',
    entryTitleUrdu: 'کُرتا پاجامہ اندراج',
    entryTitleEng: 'Kurta Pajama Measurements',
    entryTitleRoman: 'Kurta Pajama Naap Indraj',
    isImplemented: true,
    styleCheckboxes: KAMEEZ_STYLE_CHECKBOXES,
    styleFields: KAMEEZ_STYLE_FIELDS,
    sections: [
      {
        id: 'kurta',
        title: 'Kurta (کُرتا)',
        titleRoman: 'Kurta',
        fields: [
          { key: 'kurtaLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai' },
          {
            key: 'sadaAasteen',
            label: 'Sleeve Design',
            urduScript: 'آستین ڈیزائن',
            roman: 'Aasteen Design',
            fieldType: 'select',
            selectOptions: SADA_AASTEEN_OPTIONS,
          },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'collarSize', label: 'Collar', urduScript: 'کالر', roman: 'Collar' },
          { key: 'banSize', label: 'Ban', urduScript: 'بین', roman: 'Ban' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'daman', label: 'Ghera', urduScript: 'گھیرا', roman: 'Ghera' },
        ],
      },
      {
        id: 'pajama',
        title: 'Pajama / Shalwar (پاجامہ / شلوار)',
        titleRoman: 'Pajama / Shalwar',
        fields: [
          { key: 'pajamaLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پانچہ', roman: 'Paincha' },
          { key: 'pajamaInseam', label: 'Asan', urduScript: 'آسن', roman: 'Asan' },
          { key: 'shalwarHip', label: 'Shalwar Ghera', urduScript: 'شلوار گھیرا', roman: 'Shalwar Ghera' },
        ],
      },
    ],
  },
  {
    id: 'prince-coat',
    name: 'Prince Coat',
    urduName: 'پرنس کوٹ',
    romanName: 'Prince Coat',
    entryTitleUrdu: 'پرنس کوٹ اندراج',
    entryTitleEng: 'Prince Coat Measurements',
    entryTitleRoman: 'Prince Coat Naap Indraj',
    isImplemented: true,
    styleCheckboxes: [
      { key: 'chkClosedNeck', label: 'Band / Closed Neck', urdu: 'گلہ بند', roman: 'Gala Band', columnGroup: 'inner' },
      ...COAT_STYLE_CHECKBOXES.filter((c) => c.key !== 'chkSingleBreast' && c.key !== 'chkDoubleBreast'),
    ],
    sections: [
      {
        id: 'prince-coat',
        title: 'Prince Coat (پرنس کوٹ)',
        titleRoman: 'Prince Coat',
        fields: [
          { key: 'coatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'collar', label: 'Collar / Ban', urduScript: 'گلہ / بین', roman: 'Gala / Ban' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip' },
        ],
      },
    ],
  },
  {
    id: 'sherwani',
    name: 'Sherwani',
    urduName: 'شیروانی',
    romanName: 'Sherwani',
    entryTitleUrdu: 'شیروانی اندراج',
    entryTitleEng: 'Sherwani Measurements',
    entryTitleRoman: 'Sherwani Naap Indraj',
    isImplemented: true,
    styleCheckboxes: [
      { key: 'chkClosedNeck', label: 'Band / Closed Neck', urdu: 'گلہ بند', roman: 'Gala Band', columnGroup: 'inner' },
      { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'inner' },
      { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'inner' },
      { key: 'chkSingleVent', label: 'Single Vent', urdu: 'سنگل چاک', roman: 'Single Chaak', columnGroup: 'outer' },
      { key: 'chkDoubleVent', label: 'Double Vent', urdu: 'ڈبل چاک', roman: 'Double Chaak', columnGroup: 'outer' },
      { key: 'chkNoVent', label: 'No Vent', urdu: 'بغیر چاک', roman: 'Baghair Chaak', columnGroup: 'outer' },
      { key: 'chkStraightDaman', label: 'Straight Daman', urdu: 'دامن سیدھا', roman: 'Daman Seedha', columnGroup: 'outer' },
      { key: 'chkRoundDaman', label: 'Round Daman', urdu: 'دامن گول', roman: 'Daman Gol', columnGroup: 'outer' },
    ],
    sections: [
      {
        id: 'sherwani',
        title: 'Sherwani (شیروانی)',
        titleRoman: 'Sherwani',
        fields: [
          { key: 'sherwaniLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'collarBan', label: 'Collar / Ban', urduScript: 'گلہ / بین', roman: 'Gala / Ban' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip' },
          { key: 'armhole', label: 'Armhole', urduScript: 'موڈا', roman: 'Moda' },
        ],
      },
      {
        id: 'churidar',
        title: 'Churidar Pajama (چوڑیدار پاجامہ)',
        titleRoman: 'Churidar Pajama',
        fields: [
          { key: 'pajamaLength', label: 'Length', urduScript: 'لمبائی (مع چن)', roman: 'Lambai (Chun)' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پائنچہ', roman: 'Paincha' },
          { key: 'inseam', label: 'Asan / Inseam', urduScript: 'آسن', roman: 'Asan' },
          { key: 'calf', label: 'Calf', urduScript: 'پنڈلی', roman: 'Pindli' },
        ],
      },
    ],
  },
  {
    id: 'shirt',
    name: 'Formal Shirt',
    urduName: 'فارمل شرٹ',
    romanName: 'Formal Shirt',
    entryTitleUrdu: 'شرٹ اندراج',
    entryTitleEng: 'Formal Shirt Measurements',
    entryTitleRoman: 'Shirt Naap Indraj',
    isImplemented: true,
    styleCheckboxes: [
      { key: 'chkFrontPocket', label: 'Front Pocket', urdu: 'سامنے پاکٹ', roman: 'Samne Pocket', columnGroup: 'inner' },
      { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'inner' },
      { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'inner' },
      { key: 'chkStraightDaman', label: 'Straight Daman', urdu: 'دامن سیدھا', roman: 'Daman Seedha', columnGroup: 'outer' },
      { key: 'chkRoundDaman', label: 'Round Daman', urdu: 'دامن گول', roman: 'Daman Gol', columnGroup: 'outer' },
    ],
    sections: [
      {
        id: 'shirt',
        title: 'Formal Shirt (شرٹ)',
        titleRoman: 'Formal Shirt',
        fields: [
          { key: 'shirtLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera' },
          { key: 'collar', label: 'Collar Size', urduScript: 'کالر سائز', roman: 'Collar Size' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar' },
          {
            key: 'cuff',
            label: 'Cuff',
            urduScript: 'کف',
            roman: 'Cuff',
            fieldType: 'select',
            selectOptions: CUFF_SIZE_OPTIONS,
          },
          {
            key: 'cuffTip',
            label: 'Cuff Tip',
            urduScript: 'کف نوک',
            roman: 'Cuff Nok',
            fieldType: 'select',
            selectOptions: CUFF_TIP_OPTIONS,
          },
        ],
      },
    ],
  },
];
