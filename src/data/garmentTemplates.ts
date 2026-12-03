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
  fieldType?: 'text' | 'select';
  selectOptions?: SelectOptionDef[];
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
}

export const BAN_COLLAR_OPTIONS: SelectOptionDef[] = [
  { value: 'Half Ban', label: 'Half Ban', urdu: 'ہاف بین', roman: 'Half Ban' },
  { value: 'Ban Gol', label: 'Ban Round', urdu: 'بین گول', roman: 'Ban Gol' },
  { value: 'Half Ban Gol', label: 'Half Ban Round', urdu: 'ہاف بین گول', roman: 'Half Ban Gol' },
  { value: 'Collar 2(1/2)', label: 'Collar 2(1/2)', urdu: 'کالر 2(1/2)', roman: 'Collar 2(1/2)' },
  { value: 'Collar 2(3/4)', label: 'Collar 2(3/4)', urdu: 'کالر 2(3/4)', roman: 'Collar 2(3/4)' },
  { value: 'Collar 2 Button', label: 'Collar 2 Button', urdu: 'کالر 2 بٹن', roman: 'Collar 2 Button' },
  { value: 'Collar 1.5 Button', label: 'Collar 1.5 Button', urdu: 'کالر 1.5 بٹن', roman: 'Collar 1.5 Button' },
  { value: 'Collar 3', label: 'Collar 3', urdu: 'کالر 3', roman: 'Collar 3' },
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
  { value: 'Chak Patti Fit Cuff', label: 'Chak Patti Fit Cuff', urdu: 'چک پٹی فٹ کف', roman: 'Chak Patti Fit Cuff' },
  { value: 'Chak Patti Dabota Cuff', label: 'Chak Patti Dabota Cuff', urdu: 'چک پٹی ڈبوٹا کف', roman: 'Chak Patti Dabota Cuff' },
  { value: 'Kaf Aasteen', label: 'Cuff Sleeve', urdu: 'کف آستین', roman: 'Cuff Aasteen' },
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
  { value: 'Seedha Cuff', label: 'Straight Cuff', urdu: 'سیدھا کف', roman: 'Seedha Cuff' },
  { value: 'Gol Cuff', label: 'Round Cuff', urdu: 'گول کف', roman: 'Gol Cuff' },
  { value: 'Cuff Cut', label: 'Cut Cuff', urdu: 'کف کٹ', roman: 'Cuff Cut' },
  { value: 'Cuff Double Cut', label: 'Double Cut Cuff', urdu: 'کف ڈبل کٹ', roman: 'Cuff Double Cut' },
  { value: 'Cuff Double Cut Gol', label: 'Double Cut Round Cuff', urdu: 'کف ڈبل کٹ گول', roman: 'Cuff Double Cut Gol' },
  { value: 'Sada Aasteen', label: 'Simple Sleeve', urdu: 'سادہ آستین', roman: 'Sada Aasteen' },
  { value: 'Cuff Nokdar', label: 'Pointed Cuff', urdu: 'کف نوکدار', roman: 'Cuff Nokdar' },
];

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
  { value: '12', label: '12', urdu: '12' },
  { value: '12.5', label: '12.5', urdu: '12.5' },
  { value: '13', label: '13', urdu: '13' },
  { value: '13.5', label: '13.5', urdu: '13.5' },
  { value: '14', label: '14', urdu: '14' },
  { value: '14.5', label: '14.5', urdu: '14.5' },
  { value: '15', label: '15', urdu: '15' },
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
  { value: 'Nokdar Patti', label: 'Pointed Patti', urdu: 'نوکدار پٹی', roman: 'Nokdar Patti' },
  { value: 'Gum Patti', label: 'Hidden (Gum) Patti', urdu: 'گم پٹی', roman: 'Gum Patti' },
  { value: 'Sada Patti', label: 'Simple Patti', urdu: 'سادہ پٹی', roman: 'Sada Patti' },
  { value: 'Kurta Tordar', label: 'Kurta Tordar', urdu: 'کرتہ طور دار', roman: 'Kurta Tordar' },
  { value: 'Nokdar Gum', label: 'Pointed Gum Patti', urdu: 'نوکدار گم', roman: 'Nokdar Gum' },
];

export const SILAI_STYLE_OPTIONS: SelectOptionDef[] = [
  { value: 'Double Silai', label: 'Double Stitch', urdu: 'ڈبل سلائی', roman: 'Double Silai' },
  { value: 'Single Silai', label: 'Single Stitch', urdu: 'سنگل سلائی', roman: 'Single Silai' },
  { value: 'Chamak Tar Silai', label: 'Chamak Tar Stitch', urdu: 'چمک تار سلائی', roman: 'Chamak Tar Silai' },
  { value: 'Chamak Tar Single Silai', label: 'Chamak Tar Single', urdu: 'چمک تار سنگل سلائی', roman: 'Chamak Tar Single Silai' },
  { value: 'Chamak Tar Double Silai', label: 'Chamak Tar Double', urdu: 'چمک تار ڈبل سلائی', roman: 'Chamak Tar Double Silai' },
  { value: 'Chamak Tar 1 Choka', label: 'Chamak Tar 1 Choka', urdu: 'چمک تار 1 چوکہ', roman: 'Chamak Tar 1 Choka' },
  { value: 'Chamak Tar Tri Double Silai', label: 'Chamak Tar Tri-Double', urdu: 'چمک تار ٹری ڈبل سلائی', roman: 'Chamak Tar Tri Double Silai' },
  { value: 'Chamak Tar Double Tanka', label: 'Chamak Tar Double Tanka', urdu: 'چمک تار ڈبل ٹانکہ', roman: 'Chamak Tar Double Tanka' },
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

const KAMEEZ_STYLE_CHECKBOXES: StyleCheckboxDef[] = [
  { key: 'chkFrontPocket', label: 'Front Pocket', urdu: 'سامنے پاکٹ', roman: 'Samne Pocket', columnGroup: 'inner' },
  { key: 'chkSidePocket1', label: 'Side Pocket 1', urdu: 'سائیڈ پاکٹ 1', roman: 'Side Pocket 1', columnGroup: 'inner' },
  { key: 'chkSidePocket2', label: 'Side Pocket 2', urdu: 'سائیڈ پاکٹ 2', roman: 'Side Pocket 2', columnGroup: 'inner' },
  { key: 'chkShalwarPocket', label: 'Shalwar Pocket', urdu: 'شلوار پاکٹ', roman: 'Shalwar Pocket', columnGroup: 'outer' },
  { key: 'chkWithoutPleat', label: 'Without Pleat', urdu: 'بغیر پلیٹ', roman: 'Baghair Plate', columnGroup: 'outer' },
  { key: 'chkDownShoulder', label: 'Down Shoulder', urdu: 'ڈون شولڈر', roman: 'Down Shoulder', columnGroup: 'outer' },
  { key: 'chkFullShoulder', label: 'Full Shoulder', urdu: 'فل شولڈر', roman: 'Full Shoulder', columnGroup: 'outer' },
  { key: 'chkStraightDaman', label: 'Straight Daman', urdu: 'دامن سیدھا', roman: 'Daman Seedha', columnGroup: 'outer' },
  { key: 'chkRoundDaman', label: 'Round Daman', urdu: 'دامن گول', roman: 'Daman Gol', columnGroup: 'outer' },
  { key: 'chkSteelButton', label: 'Steel Button', urdu: 'سٹیل بٹن', roman: 'Steel Button', columnGroup: 'outer' },
  { key: 'chkChakpattiButton', label: 'Chakpatti Button', urdu: 'چاکپٹی بٹن', roman: 'Chakpatti Button', columnGroup: 'outer' },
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
    sections: [
      {
        id: 'kameez',
        title: 'Kameez / Shirt (قمیض شرٹ)',
        titleRoman: 'Kameez / Shirt',
        fields: [
          { key: 'kameezLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '40.0' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai', placeholder: '24.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.5' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلہ', roman: 'Gala', placeholder: '15.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '42.0' },
          { key: 'halfLoose', label: 'Half Loose', urduScript: 'ہاف لوز', roman: 'Half Loose', placeholder: '22.0' },
          { key: 'daman', label: 'Daman', urduScript: 'دامن', roman: 'Daman', placeholder: '24.0' },
          {
            key: 'cuff',
            label: 'Cuff',
            urduScript: 'کف',
            roman: 'Cuff',
            fieldType: 'select',
            selectOptions: CUFF_SIZE_OPTIONS,
          },
          {
            key: 'banType',
            label: 'Ban / Collar',
            urduScript: 'بین',
            roman: 'Ban / Collar',
            fieldType: 'select',
            selectOptions: BAN_COLLAR_OPTIONS,
          },
          {
            key: 'sadaAasteen',
            label: 'Simple Sleeve',
            urduScript: 'سادہ آستین',
            roman: 'Sada Aasteen',
            fieldType: 'select',
            selectOptions: SADA_AASTEEN_OPTIONS,
          },
        ],
      },
      {
        id: 'shalwar',
        title: 'Shalwar (شلوار)',
        titleRoman: 'Shalwar',
        fields: [
          { key: 'shalwarLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '39.0' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پانچہ', roman: 'Paincha', placeholder: '8.5' },
          { key: 'pajamaInseam', label: 'Asan', urduScript: 'آسن', roman: 'Asan', placeholder: '16.5' },
          {
            key: 'shalwarHip',
            label: 'Shalwar Ghera',
            urduScript: 'شلوار گھیر',
            roman: 'Shalwar Ghera',
            fieldType: 'select',
            selectOptions: SHALWAR_GHERA_OPTIONS,
          },
          {
            key: 'cuffTip',
            label: 'Cuff Tip',
            urduScript: 'کف نوک',
            roman: 'Cuff Nok',
            fieldType: 'select',
            selectOptions: CUFF_TIP_OPTIONS,
          },
          {
            key: 'pattiSize',
            label: 'Patti Size',
            urduScript: 'پٹی سائز',
            roman: 'Patti Size',
            fieldType: 'select',
            selectOptions: PATTI_SIZE_OPTIONS,
          },
          {
            key: 'pattiTayyar',
            label: 'Patti Length',
            urduScript: 'پٹی لمبائی',
            roman: 'Patti Lambai',
            fieldType: 'select',
            selectOptions: PATTI_LENGTH_OPTIONS,
          },
          {
            key: 'cuffWidth',
            label: 'Cuff Size',
            urduScript: 'کف سائز',
            roman: 'Cuff Size',
            fieldType: 'select',
            selectOptions: CUFF_WIDTH_OPTIONS,
          },
          {
            key: 'pattiStyle',
            label: 'Patti',
            urduScript: 'پٹی',
            roman: 'Patti',
            fieldType: 'select',
            selectOptions: PATTI_STYLE_OPTIONS,
          },
          {
            key: 'silaiStyle',
            label: 'Stitching',
            urduScript: 'سلائی',
            roman: 'Silai',
            fieldType: 'select',
            selectOptions: SILAI_STYLE_OPTIONS,
          },
          {
            key: 'moza',
            label: 'Moza',
            urduScript: 'موزه',
            roman: 'Moza',
            fieldType: 'select',
            selectOptions: MOZA_OPTIONS,
          },
          { key: 'buttonCount', label: 'Button', urduScript: 'بٹن', roman: 'Button', placeholder: '5' },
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
          { key: 'trouserLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '34.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip', placeholder: '40.0' },
          { key: 'bottom', label: 'Pancha', urduScript: 'پانچہ', roman: 'Paincha', placeholder: '14.5' },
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
          { key: 'coatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '30.0' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen', placeholder: '25.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '41.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '37.5' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip', placeholder: '42.0' },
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
          { key: 'waistcoatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '27.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '17.5' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلہ', roman: 'Gala', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '37.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip', placeholder: '41.0' },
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
    sections: [
      {
        id: 'kurta',
        title: 'Kurta (کُرتا)',
        titleRoman: 'Kurta',
        fields: [
          { key: 'kurtaLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '41.0' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai', placeholder: '24.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.5' },
          { key: 'neck', label: 'Neck (Gala)', urduScript: 'گلہ', roman: 'Gala', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '42.0' },
          { key: 'halfLoose', label: 'Half Loose', urduScript: 'ہاف لوز', roman: 'Half Loose', placeholder: '22.5' },
          { key: 'daman', label: 'Daman', urduScript: 'دامن', roman: 'Daman', placeholder: '25.0' },
          {
            key: 'cuff',
            label: 'Cuff',
            urduScript: 'کف',
            roman: 'Cuff',
            fieldType: 'select',
            selectOptions: CUFF_SIZE_OPTIONS,
          },
          {
            key: 'banType',
            label: 'Ban / Collar',
            urduScript: 'بین',
            roman: 'Ban / Collar',
            fieldType: 'select',
            selectOptions: BAN_COLLAR_OPTIONS,
          },
          {
            key: 'sadaAasteen',
            label: 'Simple Sleeve',
            urduScript: 'سادہ آستین',
            roman: 'Sada Aasteen',
            fieldType: 'select',
            selectOptions: SADA_AASTEEN_OPTIONS,
          },
        ],
      },
      {
        id: 'pajama',
        title: 'Pajama / Shalwar (پاجامہ / شلوار)',
        titleRoman: 'Pajama / Shalwar',
        fields: [
          { key: 'pajamaLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '39.0' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پانچہ', roman: 'Paincha', placeholder: '7.5' },
          { key: 'pajamaInseam', label: 'Asan', urduScript: 'آسن', roman: 'Asan', placeholder: '16.5' },
          {
            key: 'shalwarHip',
            label: 'Shalwar Ghera',
            urduScript: 'شلوار گھیر',
            roman: 'Shalwar Ghera',
            fieldType: 'select',
            selectOptions: SHALWAR_GHERA_OPTIONS,
          },
          {
            key: 'cuffTip',
            label: 'Cuff Tip',
            urduScript: 'کف نوک',
            roman: 'Cuff Nok',
            fieldType: 'select',
            selectOptions: CUFF_TIP_OPTIONS,
          },
          {
            key: 'pattiSize',
            label: 'Patti Size',
            urduScript: 'پٹی سائز',
            roman: 'Patti Size',
            fieldType: 'select',
            selectOptions: PATTI_SIZE_OPTIONS,
          },
          {
            key: 'pattiTayyar',
            label: 'Patti Length',
            urduScript: 'پٹی لمبائی',
            roman: 'Patti Lambai',
            fieldType: 'select',
            selectOptions: PATTI_LENGTH_OPTIONS,
          },
          {
            key: 'cuffWidth',
            label: 'Cuff Size',
            urduScript: 'کف سائز',
            roman: 'Cuff Size',
            fieldType: 'select',
            selectOptions: CUFF_WIDTH_OPTIONS,
          },
          {
            key: 'pattiStyle',
            label: 'Patti',
            urduScript: 'پٹی',
            roman: 'Patti',
            fieldType: 'select',
            selectOptions: PATTI_STYLE_OPTIONS,
          },
          {
            key: 'silaiStyle',
            label: 'Stitching',
            urduScript: 'سلائی',
            roman: 'Silai',
            fieldType: 'select',
            selectOptions: SILAI_STYLE_OPTIONS,
          },
          {
            key: 'moza',
            label: 'Moza',
            urduScript: 'موزه',
            roman: 'Moza',
            fieldType: 'select',
            selectOptions: MOZA_OPTIONS,
          },
          { key: 'buttonCount', label: 'Button', urduScript: 'بٹن', roman: 'Button', placeholder: '5' },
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
          { key: 'coatLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '30.5' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen', placeholder: '24.5' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.0' },
          { key: 'collar', label: 'Collar / Ban', urduScript: 'گلہ / بین', roman: 'Gala / Ban', placeholder: '16.0' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '40.5' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '37.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip', placeholder: '41.5' },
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
          { key: 'sherwaniLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '42.0' },
          { key: 'sleeveLength', label: 'Sleeve', urduScript: 'آستین', roman: 'Aasteen', placeholder: '25.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.5' },
          { key: 'collarBan', label: 'Collar / Ban', urduScript: 'گلہ / بین', roman: 'Gala / Ban', placeholder: '16.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '41.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '37.0' },
          { key: 'hip', label: 'Hip', urduScript: 'ہپ', roman: 'Hip', placeholder: '42.0' },
          { key: 'armhole', label: 'Armhole', urduScript: 'موڈھا', roman: 'Modha', placeholder: '10.0' },
        ],
      },
      {
        id: 'churidar',
        title: 'Churidar Pajama (چوڑیدار پاجامہ)',
        titleRoman: 'Churidar Pajama',
        fields: [
          { key: 'pajamaLength', label: 'Length', urduScript: 'لمبائی (مع چن)', roman: 'Lambai (Chun)', placeholder: '48.0' },
          { key: 'bottom', label: 'Paincha', urduScript: 'پائنچہ', roman: 'Paincha', placeholder: '6.5' },
          { key: 'inseam', label: 'Asan / Inseam', urduScript: 'آسن', roman: 'Asan', placeholder: '24.0' },
          { key: 'calf', label: 'Calf', urduScript: 'پنڈلی', roman: 'Pindli', placeholder: '14.0' },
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
          { key: 'shirtLength', label: 'Length', urduScript: 'لمبائی', roman: 'Lambai', placeholder: '30.0' },
          { key: 'sleeveLength', label: 'Sleeve Length', urduScript: 'آستین لمبائی', roman: 'Aasteen Lambai', placeholder: '24.0' },
          { key: 'shoulder', label: 'Shoulder (Teera)', urduScript: 'تیرا', roman: 'Teera', placeholder: '18.0' },
          { key: 'collar', label: 'Collar Size', urduScript: 'کالر سائز', roman: 'Collar Size', placeholder: '15.5' },
          { key: 'chest', label: 'Chest', urduScript: 'چھاتی', roman: 'Chaati', placeholder: '40.0' },
          { key: 'waist', label: 'Waist', urduScript: 'کمر', roman: 'Kamar', placeholder: '36.0' },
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
