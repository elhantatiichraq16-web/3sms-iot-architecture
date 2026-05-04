#include "NextTM1637.h"

// L'Mapping dial l'segments (a=1, b=2, c=4, d=8, e=16, f=32, g=64)
const uint8_t NextTM1637::_segmentMap[10] = {
    0x3F, // 0
    0x06, // 1
    0x5B, // 2
    0x4F, // 3
    0x66, // 4
    0x6D, // 5
    0x7D, // 6
    0x07, // 7
    0x7F, // 8
    0x6F  // 9
};

// **Constructor**
NextTM1637::NextTM1637(uint8_t clkPin, uint8_t dioPin) {
    _clkPin = clkPin;
    _dioPin = dioPin;
    _brightness = 3; // Default brightness (0-7)
}

void NextTM1637::begin() {
    pinMode(_clkPin, OUTPUT);
    pinMode(_dioPin, OUTPUT);
    digitalWrite(_clkPin, LOW);
    digitalWrite(_dioPin, LOW);
    clear();
    setBrightness(_brightness);
}

// **clear**
void NextTM1637::clear() {
    for (int i = 0; i < 4; i++) {
        _displayData[i] = 0x00; // 0x00 = Blank
    }
    updateDisplay();
}

// **setBrightness (0-7)**
void NextTM1637::setBrightness(uint8_t brightness) {
    _brightness = (brightness & 0x07); // N'limitoha bin 0 w 7
    
    start();
    // 0x80 (Display Control) | 0x08 (Display ON) | brightness
    writeByte(TM1637_CMD_SET_DISPLAY | 0x08 | _brightness);
    stop();
}

// **setDigitRaw**
void NextTM1637::setDigitRaw(uint8_t position, uint8_t segments) {
    if (position > 3) return;
    
    // N'7afdo 3la l'colon ila kan sha3el
    if (position == 1) {
        segments |= (_displayData[1] & 0x80);
    }
    
    _displayData[position] = segments;

    // N'sifto ghir had l'byte l'display (Fixed Address Mode)
    start();
    writeByte(TM1637_CMD_SET_DATA | 0x04); // 0x44 = Fixed address mode
    stop();
    
    start();
    writeByte(TM1637_CMD_SET_ADDR | position); // L'adresse (0xC0 + pos)
    writeByte(_displayData[position]);
    stop();
}

// **setColon**
void NextTM1637::setColon(bool state) {
    if (state) {
        _displayData[1] |= 0x80; // Sh3el l'bit 7 dial l'digit 1
    } else {
        _displayData[1] &= ~0x80; // Tfi l'bit 7
    }
    // N'3awdo n'sifto ghir l'digit 1
    setDigitRaw(1, _displayData[1] & 0x7F); // N'siftoh bla l'colon bit (kayt'zada f setDigitRaw)
}

// **showNumber**
void NextTM1637::showNumber(int number, bool leadingZeros) {
    
    bool isNegative = false;
    if (number < 0) {
        isNegative = true;
        number = abs(number);
        if (number > 999) number = 999;
    } else {
        if (number > 9999) number = 9999;
    }
    
    uint8_t digits[4];
    digits[0] = number / 1000 % 10;
    digits[1] = number / 100 % 10;
    digits[2] = number / 10 % 10;
    digits[3] = number % 10;

    bool showBlank = !leadingZeros;

    for (int i = 0; i < 4; i++) {
        if (isNegative && i == 0) {
            setDigitRaw(0, 0x40); // 0x40 = Minus "-"
            showBlank = false;
        }
        else if (digits[i] == 0 && showBlank && i < 3) {
            setDigitRaw(i, 0x00); // 0x00 = Blank
        }
        else {
            showBlank = false;
            setDigitRaw(i, _segmentMap[digits[i]]);
        }
    }
}

// **updateDisplay** (Katsift l'data kamla b'marra)
void NextTM1637::updateDisplay() {
    start();
    writeByte(TM1637_CMD_SET_DATA | 0x00); // 0x40 = Auto-increment mode
    stop();

    start();
    writeByte(TM1637_CMD_SET_ADDR | 0x00); // 0xC0 = Bda mn l'adresse 0
    for (int i = 0; i < 4; i++) {
        writeByte(_displayData[i]);
    }
    stop();
}


// --- L'FONCTIONS DIAL L'PROTOCOLE (L'KHADMA L'S3IBA) ---

void NextTM1637::start() {
    digitalWrite(_dioPin, HIGH);
    digitalWrite(_clkPin, HIGH);
    delayMicroseconds(5);
    digitalWrite(_dioPin, LOW); // DIO LOW mli CLK HIGH = START
    delayMicroseconds(5);
    digitalWrite(_clkPin, LOW);
}

void NextTM1637::stop() {
    digitalWrite(_clkPin, LOW);
    digitalWrite(_dioPin, LOW);
    delayMicroseconds(5);
    digitalWrite(_clkPin, HIGH);
    delayMicroseconds(5);
    digitalWrite(_dioPin, HIGH); // DIO HIGH mli CLK HIGH = STOP
    delayMicroseconds(5);
}

bool NextTM1637::writeByte(uint8_t data) {
    // Sift 8 bits (LSB first)
    for (int i = 0; i < 8; i++) {
        digitalWrite(_clkPin, LOW);
        
        if (data & 0x01) {
            digitalWrite(_dioPin, HIGH);
        } else {
            digitalWrite(_dioPin, LOW);
        }
        delayMicroseconds(5);
        
        digitalWrite(_clkPin, HIGH);
        delayMicroseconds(5);
        
        data >>= 1; // Shift l'bit l'jay
    }

    // Tsenna l'ACK (Acknowledgment)
    digitalWrite(_clkPin, LOW);
    pinMode(_dioPin, INPUT); // 7awwel DIO l'INPUT
    delayMicroseconds(5);

    digitalWrite(_clkPin, HIGH);
    delayMicroseconds(5);
    
    bool ack = (digitalRead(_dioPin) == LOW); // L'ACK khasso ykon LOW

    pinMode(_dioPin, OUTPUT); // Rjje3 DIO l'OUTPUT
    digitalWrite(_dioPin, LOW); // W 7etto LOW
    digitalWrite(_clkPin, LOW);
    
    return ack;
}