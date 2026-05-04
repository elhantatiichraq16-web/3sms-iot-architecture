#ifndef NEXTTM1637_H
#define NEXTTM1637_H

#include <Arduino.h>

// L'Commandes dial TM1637
#define TM1637_CMD_SET_DATA   0x40 // Amr dial ktb data
#define TM1637_CMD_SET_ADDR   0xC0 // Amr dial 7dded l'adresse
#define TM1637_CMD_SET_DISPLAY 0x80 // Amr dial control (brightness/on/off)

class NextTM1637 {
public:
    // Constructor: Kayakhod 2 pins (Clock w Data)
    NextTM1637(uint8_t clkPin, uint8_t dioPin);

    void begin();
    
    // T'reglé l'idara (mn 0 tal 7)
    void setBrightness(uint8_t brightness);
    
    // T'tfi kolchi
    void clear();
    
    // L'FONCTION LI BGHITI: T'afficher ra9m kamel (mn -999 tal 9999)
    void showNumber(int number, bool leadingZeros = false);
    
    // T'controlé l'colon (l'no9ati dial l'sa3a)
    void setColon(bool state);
    
    // T'ktb segments (raw) f chi digit (0-3)
    void setDigitRaw(uint8_t position, uint8_t segments);

private:
    uint8_t _clkPin;
    uint8_t _dioPin;
    uint8_t _brightness;
    
    // Array bach n3qlo 3la chno m'affiché (7it ma n9droch n9raw mn l'display)
    uint8_t _displayData[4]; 

    // L'Fonctions l'asliya dial l'protocole
    void start(); // Start condition
    void stop();  // Stop condition
    bool writeByte(uint8_t data); // Sift 8 bits
    
    // Fonctions mossa3ida
    void updateDisplay(); // T'sift l'array l'display

    const static uint8_t _segmentMap[10];
};

#endif